import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cache, CACHE_TTL } from '@/lib/cache';
import { injuryReportAdapter } from '@/lib/adapters/injury-reports';
import { Sport } from '@prisma/client';

export async function GET(
  request: NextRequest,
  { params }: { params: { sport: string; gameId: string } }
) {
  try {
    const sport = params.sport.toUpperCase() as Sport;
    const gameId = params.gameId;
    
    // Validate sport
    if (!Object.values(Sport).includes(sport)) {
      return NextResponse.json(
        { error: 'Invalid sport. Must be MLB, NFL, or NBA' },
        { status: 400 }
      );
    }

    const cacheKey = cache.getGameKey(sport, gameId);
    
    const gameData = await cache.getOrSet(
      cacheKey,
      async () => {
        return await getGameData(sport, gameId);
      },
      { ttl: CACHE_TTL.GAME_DATA, fallback: true }
    );

    if (!gameData) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      sport,
      game: gameData,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Game API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function getGameData(sport: Sport, gameId: string) {
  // Get game with all related data
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      edges: {
        include: {
          player: true,
        },
        orderBy: {
          edgeScore: 'desc',
        },
      },
      exploits: {
        orderBy: {
          exploitScore: 'desc',
        },
      },
    },
  });

  if (!game || game.sport !== sport) {
    return null;
  }

  // Get all players for both teams
  const homeTeamPlayers = await prisma.player.findMany({
    where: {
      sport,
      team: game.homeTeam,
      isActive: true,
    },
    include: {
      edges: {
        where: { gameId: game.id },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  const awayTeamPlayers = await prisma.player.findMany({
    where: {
      sport,
      team: game.awayTeam,
      isActive: true,
    },
    include: {
      edges: {
        where: { gameId: game.id },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  // Get injury reports
  const [homeInjuries, awayInjuries] = await Promise.all([
    injuryReportAdapter.getTeamInjuries(sport, game.homeTeam),
    injuryReportAdapter.getTeamInjuries(sport, game.awayTeam),
  ]);

  // Build team data
  const homeTeam = {
    name: game.homeTeam,
    score: game.homeScore,
    players: homeTeamPlayers.map(player => ({
      id: player.id,
      name: player.name,
      position: player.position,
      edge: player.edges[0] ? {
        edgeScore: player.edges[0].edgeScore,
        components: player.edges[0].components,
        bestProp: player.edges[0].bestProp,
        confidence: player.edges[0].confidence,
        note: player.edges[0].note,
      } : null,
      injury: homeInjuries.find(injury => injury.playerId === player.externalId),
    })),
    injuries: homeInjuries.filter(injury => 
      ['out', 'doubtful', 'questionable'].includes(injury.status)
    ),
    exploits: game.exploits.filter(exploit => 
      exploit.unit.includes(game.homeTeam) || 
      (sport === 'MLB' && exploit.unit.includes('pitcher'))
    ),
  };

  const awayTeam = {
    name: game.awayTeam,
    score: game.awayScore,
    players: awayTeamPlayers.map(player => ({
      id: player.id,
      name: player.name,
      position: player.position,
      edge: player.edges[0] ? {
        edgeScore: player.edges[0].edgeScore,
        components: player.edges[0].components,
        bestProp: player.edges[0].bestProp,
        confidence: player.edges[0].confidence,
        note: player.edges[0].note,
      } : null,
      injury: awayInjuries.find(injury => injury.playerId === player.externalId),
    })),
    injuries: awayInjuries.filter(injury => 
      ['out', 'doubtful', 'questionable'].includes(injury.status)
    ),
    exploits: game.exploits.filter(exploit => 
      exploit.unit.includes(game.awayTeam) || 
      (sport === 'MLB' && exploit.unit.includes('pitcher'))
    ),
  };

  // Get sport-specific context
  const context = await getSportSpecificContext(sport, game, homeTeam, awayTeam);

  return {
    id: game.id,
    externalId: game.externalId,
    date: game.date,
    status: game.status,
    venue: game.venue,
    weather: game.weather,
    environment: game.environment,
    homeTeam,
    awayTeam,
    context,
    topEdges: game.edges.slice(0, 10).map(edge => ({
      playerId: edge.playerId,
      playerName: edge.player.name,
      playerTeam: edge.player.team,
      playerPosition: edge.player.position,
      edgeScore: edge.edgeScore,
      components: edge.components,
      bestProp: edge.bestProp,
      confidence: edge.confidence,
      note: edge.note,
    })),
    exploits: game.exploits.map(exploit => ({
      unit: exploit.unit,
      exploitScore: exploit.exploitScore,
      components: exploit.components,
      weaknesses: exploit.weaknesses,
      targetPlayers: exploit.targetPlayers,
    })),
    summary: {
      totalPlayers: homeTeamPlayers.length + awayTeamPlayers.length,
      playersWithEdges: game.edges.length,
      avgEdgeScore: game.edges.length > 0 
        ? game.edges.reduce((sum, edge) => sum + edge.edgeScore, 0) / game.edges.length 
        : 0,
      topEdgeScore: game.edges[0]?.edgeScore || 0,
      totalExploits: game.exploits.length,
      keyInjuries: [...homeInjuries, ...awayInjuries].filter(injury => 
        ['out', 'doubtful'].includes(injury.status)
      ).length,
    },
  };
}

async function getSportSpecificContext(sport: Sport, game: any, homeTeam: any, awayTeam: any) {
  switch (sport) {
    case 'MLB':
      return {
        pitchingMatchup: {
          homePitcher: homeTeam.players.find((p: any) => p.position === 'P'),
          awayPitcher: awayTeam.players.find((p: any) => p.position === 'P'),
        },
        parkFactors: game.environment?.parkFactor || 1.0,
        weather: game.weather ? {
          temperature: game.weather.temperature,
          windSpeed: game.weather.windSpeed,
          windDirection: game.weather.windDirection,
          humidity: game.weather.humidity,
          conditions: game.weather.conditions,
        } : null,
        lineupSlots: {
          home: homeTeam.players.filter((p: any) => p.position !== 'P').slice(0, 9),
          away: awayTeam.players.filter((p: any) => p.position !== 'P').slice(0, 9),
        },
      };

    case 'NFL':
      return {
        gameScript: {
          pace: game.environment?.pace || 'average',
          impliedTotal: game.environment?.impliedTotal || 45,
          spread: game.environment?.spread || 0,
        },
        weather: game.weather ? {
          temperature: game.weather.temperature,
          windSpeed: game.weather.windSpeed,
          precipitation: game.weather.precipitation,
          conditions: game.weather.conditions,
        } : null,
        keyPositions: {
          home: {
            qb: homeTeam.players.find((p: any) => p.position === 'QB'),
            rb: homeTeam.players.filter((p: any) => p.position === 'RB'),
            wr: homeTeam.players.filter((p: any) => p.position === 'WR'),
            te: homeTeam.players.filter((p: any) => p.position === 'TE'),
          },
          away: {
            qb: awayTeam.players.find((p: any) => p.position === 'QB'),
            rb: awayTeam.players.filter((p: any) => p.position === 'RB'),
            wr: awayTeam.players.filter((p: any) => p.position === 'WR'),
            te: awayTeam.players.filter((p: any) => p.position === 'TE'),
          },
        },
      };

    case 'NBA':
      return {
        gameFlow: {
          pace: game.environment?.pace || 100,
          impliedTotal: game.environment?.impliedTotal || 220,
          backToBack: game.environment?.backToBack || false,
        },
        rotations: {
          home: {
            starters: homeTeam.players.slice(0, 5),
            bench: homeTeam.players.slice(5),
          },
          away: {
            starters: awayTeam.players.slice(0, 5),
            bench: awayTeam.players.slice(5),
          },
        },
        matchups: {
          guards: {
            home: homeTeam.players.filter((p: any) => ['PG', 'SG'].includes(p.position)),
            away: awayTeam.players.filter((p: any) => ['PG', 'SG'].includes(p.position)),
          },
          forwards: {
            home: homeTeam.players.filter((p: any) => ['SF', 'PF'].includes(p.position)),
            away: awayTeam.players.filter((p: any) => ['SF', 'PF'].includes(p.position)),
          },
          centers: {
            home: homeTeam.players.filter((p: any) => p.position === 'C'),
            away: awayTeam.players.filter((p: any) => p.position === 'C'),
          },
        },
      };

    default:
      return {};
  }
}

