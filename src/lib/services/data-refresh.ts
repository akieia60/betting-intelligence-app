import { prisma } from '../db';
import { cache } from '../cache';
import { sportsDataAdapter } from '../adapters/sportsdata';
import { weatherAdapter } from '../adapters/weather';
import { injuryReportAdapter } from '../adapters/injury-reports';
import { edgeCalculator } from '../algorithms/edge-calculator';
import { exploitabilityCalculator } from '../algorithms/exploitability-calculator';
import { Sport, RefreshType, RefreshStatus } from '@prisma/client';

export interface RefreshOptions {
  sport?: Sport;
  force?: boolean;
  types?: RefreshType[];
}

export interface RefreshResult {
  success: boolean;
  refreshId: string;
  duration: number;
  recordsProcessed: number;
  errors: string[];
}

class DataRefreshService {
  private isRefreshing = false;
  private refreshQueue: Array<{ sport: Sport; types: RefreshType[] }> = [];

  async refreshData(options: RefreshOptions = {}): Promise<RefreshResult> {
    const startTime = Date.now();
    const refreshId = await this.createRefreshRecord(options);
    
    try {
      if (this.isRefreshing && !options.force) {
        throw new Error('Refresh already in progress');
      }

      this.isRefreshing = true;
      const result = await this.performRefresh(options, refreshId);
      
      await this.updateRefreshRecord(refreshId, RefreshStatus.COMPLETED, null, result.recordsProcessed);
      
      return {
        ...result,
        refreshId,
        duration: Date.now() - startTime,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.updateRefreshRecord(refreshId, RefreshStatus.FAILED, errorMessage);
      
      return {
        success: false,
        refreshId,
        duration: Date.now() - startTime,
        recordsProcessed: 0,
        errors: [errorMessage],
      };
    } finally {
      this.isRefreshing = false;
    }
  }

  async scheduleRefresh(sport: Sport, types: RefreshType[]): Promise<void> {
    this.refreshQueue.push({ sport, types });
    
    if (!this.isRefreshing) {
      await this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    while (this.refreshQueue.length > 0 && !this.isRefreshing) {
      const item = this.refreshQueue.shift();
      if (item) {
        await this.refreshData({
          sport: item.sport,
          types: item.types,
        });
      }
    }
  }

  private async performRefresh(options: RefreshOptions, refreshId: string): Promise<Omit<RefreshResult, 'refreshId' | 'duration'>> {
    const errors: string[] = [];
    let recordsProcessed = 0;
    
    const sports = options.sport ? [options.sport] : [Sport.MLB, Sport.NFL, Sport.NBA];
    const types = options.types || [RefreshType.SCHEDULES, RefreshType.STATS, RefreshType.WEATHER, RefreshType.ODDS];

    for (const sport of sports) {
      try {
        const sportRecords = await this.refreshSportData(sport, types);
        recordsProcessed += sportRecords;
      } catch (error) {
        const errorMessage = `Error refreshing ${sport}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMessage);
        console.error(errorMessage);
      }
    }

    return {
      success: errors.length === 0,
      recordsProcessed,
      errors,
    };
  }

  private async refreshSportData(sport: Sport, types: RefreshType[]): Promise<number> {
    let recordsProcessed = 0;

    for (const type of types) {
      switch (type) {
        case RefreshType.SCHEDULES:
          recordsProcessed += await this.refreshSchedules(sport);
          break;
        case RefreshType.LINEUPS:
          recordsProcessed += await this.refreshLineups(sport);
          break;
        case RefreshType.STATS:
          recordsProcessed += await this.refreshStats(sport);
          break;
        case RefreshType.WEATHER:
          recordsProcessed += await this.refreshWeather(sport);
          break;
        case RefreshType.ODDS:
          recordsProcessed += await this.refreshOdds(sport);
          break;
        case RefreshType.FULL:
          recordsProcessed += await this.refreshSchedules(sport);
          recordsProcessed += await this.refreshLineups(sport);
          recordsProcessed += await this.refreshStats(sport);
          recordsProcessed += await this.refreshWeather(sport);
          recordsProcessed += await this.refreshOdds(sport);
          break;
      }
    }

    // After refreshing base data, calculate edges and exploitability
    recordsProcessed += await this.calculateEdges(sport);

    return recordsProcessed;
  }

  private async refreshSchedules(sport: Sport): Promise<number> {
    console.log(`Refreshing schedules for ${sport}`);
    
    try {
      let games: any[] = [];
      const currentYear = new Date().getFullYear();

      switch (sport) {
        case Sport.MLB:
          games = await sportsDataAdapter.getMLBGames();
          break;
        case Sport.NFL:
          games = await sportsDataAdapter.getNFLGames();
          break;
        case Sport.NBA:
          games = await sportsDataAdapter.getNBAGames();
          break;
      }

      let processed = 0;
      for (const game of games) {
        await this.upsertGame(sport, game);
        processed++;
      }

      // Invalidate cache
      await cache.invalidateSport(sport);

      return processed;
    } catch (error) {
      console.error(`Error refreshing schedules for ${sport}:`, error);
      return 0;
    }
  }

  private async refreshLineups(sport: Sport): Promise<number> {
    console.log(`Refreshing lineups for ${sport}`);
    
    try {
      // Get today's games
      const today = new Date();
      const games = await prisma.game.findMany({
        where: {
          sport,
          date: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
            lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
          },
        },
      });

      let processed = 0;
      for (const game of games) {
        // Refresh player data for teams in today's games
        await this.refreshTeamPlayers(sport, game.homeTeam);
        await this.refreshTeamPlayers(sport, game.awayTeam);
        processed += 2;
      }

      return processed;
    } catch (error) {
      console.error(`Error refreshing lineups for ${sport}:`, error);
      return 0;
    }
  }

  private async refreshStats(sport: Sport): Promise<number> {
    console.log(`Refreshing stats for ${sport}`);
    
    try {
      // Get recent games that need stat updates
      const recentGames = await prisma.game.findMany({
        where: {
          sport,
          date: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
        take: 50, // Limit to avoid overwhelming the API
      });

      let processed = 0;
      for (const game of recentGames) {
        try {
          let gameStats: any[] = [];
          
          switch (sport) {
            case Sport.MLB:
              gameStats = await sportsDataAdapter.getMLBPlayerStats();
              break;
            case Sport.NFL:
              // No NFL stats method available yet
              gameStats = [];
              break;
            case Sport.NBA:
              // No NBA stats method available yet
              gameStats = [];
              break;
          }

          // Process and store stats (simplified - in production, you'd have detailed stat models)
          processed++;
        } catch (gameError) {
          console.error(`Error refreshing stats for game ${game.id}:`, gameError);
        }
      }

      return processed;
    } catch (error) {
      console.error(`Error refreshing stats for ${sport}:`, error);
      return 0;
    }
  }

  private async refreshWeather(sport: Sport): Promise<number> {
    console.log(`Refreshing weather for ${sport}`);
    
    if (sport === Sport.NBA) {
      return 0; // NBA games are mostly indoors
    }

    try {
      // Get upcoming outdoor games
      const upcomingGames = await prisma.game.findMany({
        where: {
          sport,
          date: {
            gte: new Date(),
            lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next 7 days
          },
        },
      });

      let processed = 0;
      for (const game of upcomingGames) {
        try {
          // Get venue coordinates (simplified - in production, you'd have a venue database)
          const venue = this.getVenueCoordinates(game.venue || '');
          if (venue) {
            const weather = await weatherAdapter.getGameWeather(game.date, venue);
            
            // Update game with weather data
            await prisma.game.update({
              where: { id: game.id },
              data: {
                weather: weather as any,
                updatedAt: new Date(),
              },
            });
            
            processed++;
          }
        } catch (weatherError) {
          console.error(`Error refreshing weather for game ${game.id}:`, weatherError);
        }
      }

      return processed;
    } catch (error) {
      console.error(`Error refreshing weather for ${sport}:`, error);
      return 0;
    }
  }

  private async refreshOdds(sport: Sport): Promise<number> {
    console.log(`Refreshing odds for ${sport}`);
    
    try {
      // Get today's and tomorrow's games
      const games = await prisma.game.findMany({
        where: {
          sport,
          date: {
            gte: new Date(),
            lte: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // Next 2 days
          },
        },
      });

      let processed = 0;
      for (const game of games) {
        try {
          const odds = await sportsDataAdapter.getGameOdds(sport.toLowerCase(), parseInt(game.externalId));
          const playerProps = await sportsDataAdapter.getPlayerProps(sport.toLowerCase(), parseInt(game.externalId));
          
          // Store odds data (simplified - in production, you'd have detailed odds models)
          processed++;
        } catch (oddsError) {
          console.error(`Error refreshing odds for game ${game.id}:`, oddsError);
        }
      }

      return processed;
    } catch (error) {
      console.error(`Error refreshing odds for ${sport}:`, error);
      return 0;
    }
  }

  private async calculateEdges(sport: Sport): Promise<number> {
    console.log(`Calculating edges for ${sport}`);
    
    try {
      // Get today's games
      const today = new Date();
      const games = await prisma.game.findMany({
        where: {
          sport,
          date: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
            lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
          },
        },
        include: {
          edges: true,
          exploits: true,
        },
      });

      let processed = 0;
      for (const game of games) {
        // Get players for both teams
        const players = await this.getGamePlayers(sport, game.homeTeam, game.awayTeam);
        
        for (const player of players) {
          try {
            // Calculate edge for this player
            const edgeInput = await this.buildEdgeInput(sport, player, game);
            const edgeResult = edgeCalculator.calculateEdge(edgeInput);
            
            // Upsert edge record
            await prisma.edge.upsert({
              where: {
                gameId_playerId: {
                  gameId: game.id,
                  playerId: player.id,
                },
              },
              update: {
                edgeScore: edgeResult.edgeScore,
                components: edgeResult.components as any,
                bestProp: edgeResult.bestProp,
                confidence: edgeResult.confidence,
                note: edgeResult.note,
                updatedAt: new Date(),
              },
              create: {
                sport,
                gameId: game.id,
                playerId: player.id,
                edgeScore: edgeResult.edgeScore,
                components: edgeResult.components as any,
                bestProp: edgeResult.bestProp,
                confidence: edgeResult.confidence,
                note: edgeResult.note,
              },
            });
            
            processed++;
          } catch (edgeError) {
            console.error(`Error calculating edge for player ${player.id}:`, edgeError);
          }
        }

        // Calculate exploitability for opponents
        await this.calculateGameExploitability(sport, game);
      }

      return processed;
    } catch (error) {
      console.error(`Error calculating edges for ${sport}:`, error);
      return 0;
    }
  }

  // Helper methods
  private async createRefreshRecord(options: RefreshOptions): Promise<string> {
    const refresh = await prisma.dataRefresh.create({
      data: {
        sport: options.sport || Sport.MLB,
        type: options.types?.[0] || RefreshType.FULL,
        status: RefreshStatus.RUNNING,
        metadata: options as any,
      },
    });
    
    return refresh.id;
  }

  private async updateRefreshRecord(
    refreshId: string,
    status: RefreshStatus,
    error?: string | null,
    recordsProcessed?: number
  ): Promise<void> {
    await prisma.dataRefresh.update({
      where: { id: refreshId },
      data: {
        status,
        endedAt: new Date(),
        error,
        metadata: recordsProcessed ? { recordsProcessed } : undefined,
      },
    });
  }

  private async upsertGame(sport: Sport, gameData: any): Promise<void> {
    await prisma.game.upsert({
      where: {
        sport_externalId: {
          sport,
          externalId: gameData.GameID?.toString() || gameData.id?.toString(),
        },
      },
      update: {
        date: new Date(gameData.Date || gameData.DateTime),
        homeTeam: gameData.HomeTeam || gameData.home,
        awayTeam: gameData.AwayTeam || gameData.away,
        homeScore: gameData.HomeScore,
        awayScore: gameData.AwayScore,
        status: this.mapGameStatus(gameData.Status),
        venue: gameData.Stadium || gameData.venue,
        updatedAt: new Date(),
      },
      create: {
        sport,
        externalId: gameData.GameID?.toString() || gameData.id?.toString(),
        date: new Date(gameData.Date || gameData.DateTime),
        homeTeam: gameData.HomeTeam || gameData.home,
        awayTeam: gameData.AwayTeam || gameData.away,
        homeScore: gameData.HomeScore,
        awayScore: gameData.AwayScore,
        status: this.mapGameStatus(gameData.Status),
        venue: gameData.Stadium || gameData.venue,
      },
    });
  }

  private async refreshTeamPlayers(sport: Sport, team: string): Promise<void> {
    try {
      let players: any[] = [];
      
      switch (sport) {
        case Sport.MLB:
          players = await sportsDataAdapter.getMLBPlayers(team);
          break;
        case Sport.NFL:
          players = await sportsDataAdapter.getNFLPlayers(team);
          break;
        case Sport.NBA:
          players = await sportsDataAdapter.getNBAPlayers(team);
          break;
      }

      for (const playerData of players) {
        await prisma.player.upsert({
          where: {
            sport_externalId: {
              sport,
              externalId: playerData.PlayerID?.toString() || playerData.id?.toString(),
            },
          },
          update: {
            name: playerData.Name || playerData.name,
            team: playerData.Team || playerData.team,
            position: playerData.Position || playerData.position,
            isActive: playerData.Active !== false,
            updatedAt: new Date(),
          },
          create: {
            sport,
            externalId: playerData.PlayerID?.toString() || playerData.id?.toString(),
            name: playerData.Name || playerData.name,
            team: playerData.Team || playerData.team,
            position: playerData.Position || playerData.position,
            isActive: playerData.Active !== false,
          },
        });
      }
    } catch (error) {
      console.error(`Error refreshing players for ${sport} ${team}:`, error);
    }
  }

  private mapGameStatus(status: string): any {
    const statusLower = status?.toLowerCase() || '';
    
    if (statusLower.includes('final') || statusLower.includes('completed')) {
      return 'FINAL';
    }
    if (statusLower.includes('live') || statusLower.includes('progress')) {
      return 'LIVE';
    }
    if (statusLower.includes('postponed')) {
      return 'POSTPONED';
    }
    if (statusLower.includes('cancelled')) {
      return 'CANCELLED';
    }
    
    return 'SCHEDULED';
  }

  private getVenueCoordinates(venue: string): { lat: number; lng: number; isDome?: boolean } | null {
    // Simplified venue mapping - in production, you'd have a comprehensive venue database
    const venues: Record<string, { lat: number; lng: number; isDome?: boolean }> = {
      'Yankee Stadium': { lat: 40.8296, lng: -73.9262 },
      'Fenway Park': { lat: 42.3467, lng: -71.0972 },
      'Wrigley Field': { lat: 41.9484, lng: -87.6553 },
      'Lambeau Field': { lat: 44.5013, lng: -88.0622 },
      'MetLife Stadium': { lat: 40.8135, lng: -74.0745 },
      // Add more venues as needed
    };

    return venues[venue] || null;
  }

  private async getGamePlayers(sport: Sport, homeTeam: string, awayTeam: string): Promise<any[]> {
    return prisma.player.findMany({
      where: {
        sport,
        team: { in: [homeTeam, awayTeam] },
        isActive: true,
      },
    });
  }

  private async buildEdgeInput(sport: Sport, player: any, game: any): Promise<any> {
    // Simplified edge input building - in production, you'd gather comprehensive data
    return {
      sport,
      playerId: player.id,
      gameId: game.id,
      playerStats: {}, // Would fetch from stats service
      opponentStats: {}, // Would fetch opponent data
      gameEnvironment: game.weather || {},
      recentPerformance: [], // Would fetch recent games
    };
  }

  private async calculateGameExploitability(sport: Sport, game: any): Promise<void> {
    // Simplified exploitability calculation - in production, you'd have detailed opponent analysis
    console.log(`Calculating exploitability for ${sport} game ${game.id}`);
  }

  // Public methods for manual refresh triggers
  async refreshSport(sport: Sport): Promise<RefreshResult> {
    return this.refreshData({ sport, types: [RefreshType.FULL] });
  }

  async refreshGameData(): Promise<RefreshResult> {
    return this.refreshData({ types: [RefreshType.SCHEDULES, RefreshType.STATS] });
  }

  async refreshWeatherData(): Promise<RefreshResult> {
    return this.refreshData({ types: [RefreshType.WEATHER] });
  }

  async refreshOddsData(): Promise<RefreshResult> {
    return this.refreshData({ types: [RefreshType.ODDS] });
  }

  // Status methods
  isCurrentlyRefreshing(): boolean {
    return this.isRefreshing;
  }

  getQueueLength(): number {
    return this.refreshQueue.length;
  }

  async getLastRefresh(sport?: Sport): Promise<any> {
    return prisma.dataRefresh.findFirst({
      where: sport ? { sport } : undefined,
      orderBy: { startedAt: 'desc' },
    });
  }
}

export const dataRefreshService = new DataRefreshService();

