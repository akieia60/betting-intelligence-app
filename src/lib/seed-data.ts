import { prisma } from './db';
import { Sport, GameStatus } from '@prisma/client';

export async function seedDatabase() {
  console.log('Starting database seeding...');

  try {
    // Clear existing data
    await prisma.edge.deleteMany();
    await prisma.exploit.deleteMany();
    await prisma.player.deleteMany();
    await prisma.game.deleteMany();

    // Seed MLB data
    const mlbGames = await seedMLBGames();
    const mlbPlayers = await seedMLBPlayers();
    await seedMLBEdges(mlbGames, mlbPlayers);

    // Seed NFL data
    const nflGames = await seedNFLGames();
    const nflPlayers = await seedNFLPlayers();
    await seedNFLEdges(nflGames, nflPlayers);

    // Seed NBA data
    const nbaGames = await seedNBAGames();
    const nbaPlayers = await seedNBAPlayers();
    await seedNBAEdges(nbaGames, nbaPlayers);

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

async function seedMLBGames() {
  const today = new Date();
  const games = [
    {
      sport: Sport.MLB,
      externalId: 'mlb_001',
      date: today,
      homeTeam: 'NYY',
      awayTeam: 'BOS',
      status: GameStatus.SCHEDULED,
      venue: 'Yankee Stadium',
      weather: {
        temperature: 78,
        humidity: 65,
        windSpeed: 8,
        windDirection: 'SW',
        conditions: 'clear',
      },
    },
    {
      sport: Sport.MLB,
      externalId: 'mlb_002',
      date: today,
      homeTeam: 'LAD',
      awayTeam: 'SF',
      status: GameStatus.SCHEDULED,
      venue: 'Dodger Stadium',
      weather: {
        temperature: 82,
        humidity: 45,
        windSpeed: 12,
        windDirection: 'W',
        conditions: 'clear',
      },
    },
    {
      sport: Sport.MLB,
      externalId: 'mlb_003',
      date: today,
      homeTeam: 'HOU',
      awayTeam: 'TEX',
      status: GameStatus.SCHEDULED,
      venue: 'Minute Maid Park',
      weather: {
        temperature: 85,
        humidity: 70,
        windSpeed: 5,
        windDirection: 'S',
        conditions: 'clear',
      },
    },
  ];

  const createdGames = [];
  for (const game of games) {
    const created = await prisma.game.create({ data: game });
    createdGames.push(created);
  }

  return createdGames;
}

async function seedMLBPlayers() {
  const players = [
    { sport: Sport.MLB, externalId: 'mlb_p001', name: 'Aaron Judge', team: 'NYY', position: 'OF', isActive: true },
    { sport: Sport.MLB, externalId: 'mlb_p002', name: 'Mookie Betts', team: 'LAD', position: 'OF', isActive: true },
    { sport: Sport.MLB, externalId: 'mlb_p003', name: 'Jose Altuve', team: 'HOU', position: '2B', isActive: true },
    { sport: Sport.MLB, externalId: 'mlb_p004', name: 'Rafael Devers', team: 'BOS', position: '3B', isActive: true },
    { sport: Sport.MLB, externalId: 'mlb_p005', name: 'Freddie Freeman', team: 'LAD', position: '1B', isActive: true },
    { sport: Sport.MLB, externalId: 'mlb_p006', name: 'Corey Seager', team: 'TEX', position: 'SS', isActive: true },
  ];

  const createdPlayers = [];
  for (const player of players) {
    const created = await prisma.player.create({ data: player });
    createdPlayers.push(created);
  }

  return createdPlayers;
}

async function seedMLBEdges(games: any[], players: any[]) {
  const edges = [
    {
      sport: Sport.MLB,
      gameId: games[0].id,
      playerId: players[0].id, // Aaron Judge
      edgeScore: 0.89,
      components: {
        pitchMatchEdge: 0.85,
        recentForm: 0.78,
        environment: 0.92,
        slotVulnerability: 0.71,
      },
      bestProp: 'Home Runs',
      confidence: 0.87,
      note: 'Strong pitch matchup advantage, favorable weather conditions',
    },
    {
      sport: Sport.MLB,
      gameId: games[1].id,
      playerId: players[1].id, // Mookie Betts
      edgeScore: 0.78,
      components: {
        pitchMatchEdge: 0.72,
        recentForm: 0.85,
        environment: 0.68,
        slotVulnerability: 0.82,
      },
      bestProp: 'Total Bases',
      confidence: 0.75,
      note: 'Hot recent form, good slot vulnerability',
    },
    {
      sport: Sport.MLB,
      gameId: games[2].id,
      playerId: players[2].id, // Jose Altuve
      edgeScore: 0.72,
      components: {
        pitchMatchEdge: 0.68,
        recentForm: 0.74,
        environment: 0.71,
        slotVulnerability: 0.75,
      },
      bestProp: 'Hits + Runs + RBIs',
      confidence: 0.73,
      note: 'Consistent performer, good matchup',
    },
  ];

  for (const edge of edges) {
    await prisma.edge.create({ data: edge });
  }
}

async function seedNFLGames() {
  const today = new Date();
  const games = [
    {
      sport: Sport.NFL,
      externalId: 'nfl_001',
      date: today,
      homeTeam: 'BUF',
      awayTeam: 'MIA',
      status: GameStatus.SCHEDULED,
      venue: 'Highmark Stadium',
      weather: {
        temperature: 45,
        humidity: 60,
        windSpeed: 15,
        windDirection: 'NW',
        conditions: 'cloudy',
      },
    },
    {
      sport: Sport.NFL,
      externalId: 'nfl_002',
      date: today,
      homeTeam: 'KC',
      awayTeam: 'LV',
      status: GameStatus.SCHEDULED,
      venue: 'Arrowhead Stadium',
      weather: {
        temperature: 52,
        humidity: 55,
        windSpeed: 8,
        windDirection: 'S',
        conditions: 'clear',
      },
    },
  ];

  const createdGames = [];
  for (const game of games) {
    const created = await prisma.game.create({ data: game });
    createdGames.push(created);
  }

  return createdGames;
}

async function seedNFLPlayers() {
  const players = [
    { sport: Sport.NFL, externalId: 'nfl_p001', name: 'Josh Allen', team: 'BUF', position: 'QB', isActive: true },
    { sport: Sport.NFL, externalId: 'nfl_p002', name: 'Tyreek Hill', team: 'MIA', position: 'WR', isActive: true },
    { sport: Sport.NFL, externalId: 'nfl_p003', name: 'Patrick Mahomes', team: 'KC', position: 'QB', isActive: true },
    { sport: Sport.NFL, externalId: 'nfl_p004', name: 'Davante Adams', team: 'LV', position: 'WR', isActive: true },
    { sport: Sport.NFL, externalId: 'nfl_p005', name: 'Stefon Diggs', team: 'BUF', position: 'WR', isActive: true },
    { sport: Sport.NFL, externalId: 'nfl_p006', name: 'Travis Kelce', team: 'KC', position: 'TE', isActive: true },
  ];

  const createdPlayers = [];
  for (const player of players) {
    const created = await prisma.player.create({ data: player });
    createdPlayers.push(created);
  }

  return createdPlayers;
}

async function seedNFLEdges(games: any[], players: any[]) {
  const edges = [
    {
      sport: Sport.NFL,
      gameId: games[0].id,
      playerId: players[0].id, // Josh Allen
      edgeScore: 0.85,
      components: {
        roleUsage: 0.88,
        opponentWeakness: 0.82,
        environment: 0.75,
        recentForm: 0.89,
      },
      bestProp: 'Passing Yards',
      confidence: 0.83,
      note: 'High usage expected, weak opponent defense',
    },
    {
      sport: Sport.NFL,
      gameId: games[0].id,
      playerId: players[1].id, // Tyreek Hill
      edgeScore: 0.76,
      components: {
        roleUsage: 0.79,
        opponentWeakness: 0.73,
        environment: 0.68,
        recentForm: 0.84,
      },
      bestProp: 'Receiving Yards',
      confidence: 0.74,
      note: 'Good recent form, favorable matchup',
    },
    {
      sport: Sport.NFL,
      gameId: games[1].id,
      playerId: players[2].id, // Patrick Mahomes
      edgeScore: 0.81,
      components: {
        roleUsage: 0.85,
        opponentWeakness: 0.78,
        environment: 0.82,
        recentForm: 0.79,
      },
      bestProp: 'Passing Yards',
      confidence: 0.80,
      note: 'Elite usage, good game script',
    },
  ];

  for (const edge of edges) {
    await prisma.edge.create({ data: edge });
  }
}

async function seedNBAGames() {
  const today = new Date();
  const games = [
    {
      sport: Sport.NBA,
      externalId: 'nba_001',
      date: today,
      homeTeam: 'LAL',
      awayTeam: 'BOS',
      status: GameStatus.SCHEDULED,
      venue: 'Crypto.com Arena',
    },
    {
      sport: Sport.NBA,
      externalId: 'nba_002',
      date: today,
      homeTeam: 'GSW',
      awayTeam: 'DAL',
      status: GameStatus.SCHEDULED,
      venue: 'Chase Center',
    },
    {
      sport: Sport.NBA,
      externalId: 'nba_003',
      date: today,
      homeTeam: 'MIA',
      awayTeam: 'PHI',
      status: GameStatus.SCHEDULED,
      venue: 'FTX Arena',
    },
  ];

  const createdGames = [];
  for (const game of games) {
    const created = await prisma.game.create({ data: game });
    createdGames.push(created);
  }

  return createdGames;
}

async function seedNBAPlayers() {
  const players = [
    { sport: Sport.NBA, externalId: 'nba_p001', name: 'LeBron James', team: 'LAL', position: 'SF', isActive: true },
    { sport: Sport.NBA, externalId: 'nba_p002', name: 'Jayson Tatum', team: 'BOS', position: 'SF', isActive: true },
    { sport: Sport.NBA, externalId: 'nba_p003', name: 'Stephen Curry', team: 'GSW', position: 'PG', isActive: true },
    { sport: Sport.NBA, externalId: 'nba_p004', name: 'Luka Dončić', team: 'DAL', position: 'PG', isActive: true },
    { sport: Sport.NBA, externalId: 'nba_p005', name: 'Jimmy Butler', team: 'MIA', position: 'SF', isActive: true },
    { sport: Sport.NBA, externalId: 'nba_p006', name: 'Joel Embiid', team: 'PHI', position: 'C', isActive: true },
  ];

  const createdPlayers = [];
  for (const player of players) {
    const created = await prisma.player.create({ data: player });
    createdPlayers.push(created);
  }

  return createdPlayers;
}

async function seedNBAEdges(games: any[], players: any[]) {
  const edges = [
    {
      sport: Sport.NBA,
      gameId: games[0].id,
      playerId: players[0].id, // LeBron James
      edgeScore: 0.79,
      components: {
        minutesUsage: 0.82,
        roleUsage: 0.85,
        opponentWeakness: 0.74,
        environment: 0.76,
      },
      bestProp: 'Points + Rebounds + Assists',
      confidence: 0.77,
      note: 'High minutes projection, favorable matchup',
    },
    {
      sport: Sport.NBA,
      gameId: games[1].id,
      playerId: players[3].id, // Luka Dončić
      edgeScore: 0.82,
      components: {
        minutesUsage: 0.88,
        roleUsage: 0.89,
        opponentWeakness: 0.76,
        environment: 0.75,
      },
      bestProp: 'Points + Assists',
      confidence: 0.81,
      note: 'Elite usage, high minutes expected',
    },
    {
      sport: Sport.NBA,
      gameId: games[2].id,
      playerId: players[4].id, // Jimmy Butler
      edgeScore: 0.74,
      components: {
        minutesUsage: 0.76,
        roleUsage: 0.78,
        opponentWeakness: 0.72,
        environment: 0.70,
      },
      bestProp: 'Points',
      confidence: 0.72,
      note: 'Solid usage, good matchup',
    },
  ];

  for (const edge of edges) {
    await prisma.edge.create({ data: edge });
  }
}

