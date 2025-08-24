import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cache, CACHE_TTL } from '@/lib/cache';
import { injuryReportAdapter } from '@/lib/adapters/injury-reports';
import { Sport } from '@prisma/client';

export async function GET(
  request: NextRequest,
  { params }: { params: { sport: string } }
) {
  try {
    const sport = params.sport.toUpperCase() as Sport;
    
    // Validate sport
    if (!Object.values(Sport).includes(sport)) {
      return NextResponse.json(
        { error: 'Invalid sport. Must be MLB, NFL, or NBA' },
        { status: 400 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];
    
    const cacheKey = cache.getSlateKey(sport, date);
    
    const slate = await cache.getOrSet(
      cacheKey,
      async () => {
        return await getSlateData(sport, date);
      },
      { ttl: CACHE_TTL.SLATE, fallback: true }
    );

    return NextResponse.json({
      sport,
      date,
      slate,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Slate API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function getSlateData(sport: Sport, date: string) {
  const targetDate = new Date(date);
  const nextDay = new Date(targetDate);
  nextDay.setDate(nextDay.getDate() + 1);

  // Get games for the specified date
  const games = await prisma.game.findMany({
    where: {
      sport,
      date: {
        gte: targetDate,
        lt: nextDay,
      },
    },
    include: {
      edges: {
        include: {
          player: true,
        },
        orderBy: {
          edgeScore: 'desc',
        },
        take: 10, // Top 10 edges per game
      },
      exploits: {
        orderBy: {
          exploitScore: 'desc',
        },
      },
    },
    orderBy: {
      date: 'asc',
    },
  });

  // Get injury reports for teams playing today
  const teams = [...new Set(games.flatMap(game => [game.homeTeam, game.awayTeam]))];
  const injuries = await Promise.all(
    teams.map(team => injuryReportAdapter.getTeamInjuries(sport, team))
  );
  const allInjuries = injuries.flat();

  // Build slate response
  const slate = {
    games: games.map(game => ({
      id: game.id,
      externalId: game.externalId,
      date: game.date,
      homeTeam: game.homeTeam,
      awayTeam: game.awayTeam,
      homeScore: game.homeScore,
      awayScore: game.awayScore,
      status: game.status,
      venue: game.venue,
      weather: game.weather,
      environment: game.environment,
      topEdges: game.edges.slice(0, 5).map(edge => ({
        playerId: edge.playerId,
        playerName: edge.player.name,
        playerTeam: edge.player.team,
        playerPosition: edge.player.position,
        edgeScore: edge.edgeScore,
        bestProp: edge.bestProp,
        confidence: edge.confidence,
        note: edge.note,
      })),
      exploits: game.exploits.map(exploit => ({
        unit: exploit.unit,
        exploitScore: exploit.exploitScore,
        weaknesses: exploit.weaknesses,
        targetPlayers: exploit.targetPlayers,
      })),
      injuries: allInjuries.filter(injury => 
        injury.team === game.homeTeam || injury.team === game.awayTeam
      ).filter(injury => 
        ['out', 'doubtful', 'questionable'].includes(injury.status)
      ),
    })),
    summary: {
      totalGames: games.length,
      totalEdges: games.reduce((sum, game) => sum + game.edges.length, 0),
      totalExploits: games.reduce((sum, game) => sum + game.exploits.length, 0),
      keyInjuries: allInjuries.filter(injury => 
        ['out', 'doubtful'].includes(injury.status)
      ).length,
      avgEdgeScore: games.length > 0 
        ? games.reduce((sum, game) => 
            sum + (game.edges[0]?.edgeScore || 0), 0
          ) / games.length 
        : 0,
    },
    metadata: {
      sport,
      date,
      refreshedAt: new Date().toISOString(),
      dataStale: false, // Would check actual data freshness in production
    },
  };

  return slate;
}

