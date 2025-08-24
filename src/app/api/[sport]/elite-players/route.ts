import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cache, CACHE_TTL } from '@/lib/cache';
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
    const limit = parseInt(searchParams.get('limit') || '25');
    const minEdgeScore = parseFloat(searchParams.get('minEdgeScore') || '0.5');
    const minConfidence = parseFloat(searchParams.get('minConfidence') || '0.6');
    const position = searchParams.get('position');
    const propType = searchParams.get('propType');
    
    const cacheKey = `elite-players:${sport}:${date}:${limit}:${minEdgeScore}:${minConfidence}:${position || 'all'}:${propType || 'all'}`;
    
    const elitePlayers = await cache.getOrSet(
      cacheKey,
      async () => {
        return await getElitePlayers(sport, date, {
          limit,
          minEdgeScore,
          minConfidence,
          position,
          propType,
        });
      },
      { ttl: CACHE_TTL.EDGES, fallback: true }
    );

    return NextResponse.json({
      sport,
      date,
      filters: {
        limit,
        minEdgeScore,
        minConfidence,
        position,
        propType,
      },
      elitePlayers,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Elite players API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function getElitePlayers(
  sport: Sport,
  date: string,
  filters: {
    limit: number;
    minEdgeScore: number;
    minConfidence: number;
    position?: string | null;
    propType?: string | null;
  }
) {
  const targetDate = new Date(date);
  const nextDay = new Date(targetDate);
  nextDay.setDate(nextDay.getDate() + 1);

  // Build where clause
  const whereClause: any = {
    sport,
    game: {
      date: {
        gte: targetDate,
        lt: nextDay,
      },
    },
    edgeScore: {
      gte: filters.minEdgeScore,
    },
  };

  if (filters.minConfidence) {
    whereClause.confidence = {
      gte: filters.minConfidence,
    };
  }

  if (filters.position) {
    whereClause.player = {
      position: filters.position,
    };
  }

  if (filters.propType) {
    whereClause.bestProp = {
      contains: filters.propType,
      mode: 'insensitive',
    };
  }

  // Get top edges
  const edges = await prisma.edge.findMany({
    where: whereClause,
    include: {
      player: true,
      game: {
        select: {
          id: true,
          date: true,
          homeTeam: true,
          awayTeam: true,
          status: true,
          venue: true,
          weather: true,
        },
      },
    },
    orderBy: [
      { edgeScore: 'desc' },
      { confidence: 'desc' },
    ],
    take: filters.limit,
  });

  // Group by different categories for better presentation
  const elitePlayers = {
    topOverall: edges.slice(0, 10).map(edge => formatElitePlayer(edge, sport)),
    byPosition: groupByPosition(edges, sport),
    byPropType: groupByPropType(edges),
    byConfidence: edges
      .filter(edge => edge.confidence && edge.confidence >= 0.8)
      .slice(0, 10)
      .map(edge => formatElitePlayer(edge, sport)),
    byGame: groupByGame(edges),
    summary: {
      totalPlayers: edges.length,
      avgEdgeScore: edges.length > 0 
        ? edges.reduce((sum, edge) => sum + edge.edgeScore, 0) / edges.length 
        : 0,
      avgConfidence: edges.length > 0 
        ? edges.reduce((sum, edge) => sum + (edge.confidence || 0), 0) / edges.length 
        : 0,
      topEdgeScore: edges[0]?.edgeScore || 0,
      uniqueGames: new Set(edges.map(edge => edge.gameId)).size,
      uniqueTeams: new Set(edges.map(edge => edge.player.team)).size,
      propTypeDistribution: getPropTypeDistribution(edges),
      positionDistribution: getPositionDistribution(edges),
    },
  };

  return elitePlayers;
}

function formatElitePlayer(edge: any, sport: Sport) {
  const opponent = edge.player.team === edge.game.homeTeam 
    ? edge.game.awayTeam 
    : edge.game.homeTeam;

  return {
    playerId: edge.player.id,
    playerName: edge.player.name,
    team: edge.player.team,
    position: edge.player.position,
    opponent,
    gameId: edge.game.id,
    gameDate: edge.game.date,
    venue: edge.game.venue,
    gameStatus: edge.game.status,
    edgeScore: edge.edgeScore,
    confidence: edge.confidence,
    bestProp: edge.bestProp,
    note: edge.note,
    components: edge.components,
    weather: edge.game.weather,
    rank: 0, // Will be set by caller
    tier: getPlayerTier(edge.edgeScore, edge.confidence),
    tags: generatePlayerTags(edge, sport),
  };
}

function groupByPosition(edges: any[], sport: Sport) {
  const positions = getRelevantPositions(sport);
  const grouped: Record<string, any[]> = {};

  for (const position of positions) {
    grouped[position] = edges
      .filter(edge => edge.player.position === position)
      .slice(0, 5)
      .map(edge => formatElitePlayer(edge, sport));
  }

  return grouped;
}

function groupByPropType(edges: any[]) {
  const propTypes = [...new Set(edges.map(edge => edge.bestProp).filter(Boolean))];
  const grouped: Record<string, any[]> = {};

  for (const propType of propTypes) {
    grouped[propType] = edges
      .filter(edge => edge.bestProp === propType)
      .slice(0, 5)
      .map(edge => formatElitePlayer(edge, 'MLB')); // Sport doesn't matter for this formatting
  }

  return grouped;
}

function groupByGame(edges: any[]) {
  const gameGroups: Record<string, any[]> = {};

  for (const edge of edges) {
    const gameKey = `${edge.game.awayTeam} @ ${edge.game.homeTeam}`;
    if (!gameGroups[gameKey]) {
      gameGroups[gameKey] = [];
    }
    gameGroups[gameKey].push(formatElitePlayer(edge, 'MLB'));
  }

  // Return top 3 players per game, sorted by edge score
  const result: Record<string, any> = {};
  for (const [gameKey, players] of Object.entries(gameGroups)) {
    result[gameKey] = {
      game: players[0]?.gameId ? {
        id: players[0].gameId,
        date: players[0].gameDate,
        venue: players[0].venue,
        status: players[0].gameStatus,
      } : null,
      players: players.slice(0, 3),
    };
  }

  return result;
}

function getPlayerTier(edgeScore: number, confidence?: number | null): 'elite' | 'strong' | 'solid' | 'speculative' {
  const conf = confidence || 0;
  
  if (edgeScore >= 0.8 && conf >= 0.8) return 'elite';
  if (edgeScore >= 0.7 && conf >= 0.7) return 'strong';
  if (edgeScore >= 0.6 && conf >= 0.6) return 'solid';
  return 'speculative';
}

function generatePlayerTags(edge: any, sport: Sport): string[] {
  const tags: string[] = [];
  
  // Edge score tags
  if (edge.edgeScore >= 0.8) tags.push('🔥 Elite Edge');
  else if (edge.edgeScore >= 0.7) tags.push('⭐ Strong Edge');
  
  // Confidence tags
  if (edge.confidence && edge.confidence >= 0.8) tags.push('✅ High Confidence');
  
  // Weather tags (for outdoor sports)
  if (edge.game.weather && sport !== 'NBA') {
    const weather = edge.game.weather;
    if (weather.windSpeed > 15) tags.push('💨 Windy');
    if (weather.temperature > 85) tags.push('🌡️ Hot');
    if (weather.temperature < 40) tags.push('❄️ Cold');
    if (weather.precipitation > 0) tags.push('🌧️ Rain');
  }
  
  // Sport-specific tags
  if (sport === 'MLB') {
    if (edge.components?.environment > 0.7) tags.push('🏟️ Park Boost');
    if (edge.components?.pitchMatchEdge > 0.7) tags.push('⚾ Pitch Advantage');
  } else if (sport === 'NFL') {
    if (edge.components?.roleUsage > 0.8) tags.push('📈 High Usage');
    if (edge.components?.opponentWeakness > 0.7) tags.push('🎯 Weak Defense');
  } else if (sport === 'NBA') {
    if (edge.components?.minutesUsage > 0.8) tags.push('⏰ High Minutes');
    if (edge.components?.paceAdvantage > 0.7) tags.push('🏃 Fast Pace');
  }
  
  return tags;
}

function getRelevantPositions(sport: Sport): string[] {
  switch (sport) {
    case 'MLB':
      return ['P', 'C', '1B', '2B', '3B', 'SS', 'OF'];
    case 'NFL':
      return ['QB', 'RB', 'WR', 'TE', 'K', 'DST'];
    case 'NBA':
      return ['PG', 'SG', 'SF', 'PF', 'C'];
    default:
      return [];
  }
}

function getPropTypeDistribution(edges: any[]): Record<string, number> {
  const distribution: Record<string, number> = {};
  
  for (const edge of edges) {
    if (edge.bestProp) {
      distribution[edge.bestProp] = (distribution[edge.bestProp] || 0) + 1;
    }
  }
  
  return distribution;
}

function getPositionDistribution(edges: any[]): Record<string, number> {
  const distribution: Record<string, number> = {};
  
  for (const edge of edges) {
    const position = edge.player.position;
    distribution[position] = (distribution[position] || 0) + 1;
  }
  
  return distribution;
}

