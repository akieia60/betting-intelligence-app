import axios from 'axios';
import { cache, CACHE_TTL } from '../cache';
import { 
  mockMLBGames, 
  mockMLBPlayers, 
  mockMLBStats,
  mockNFLGames,
  mockNFLPlayers,
  mockNBAGames,
  mockNBAPlayers,
  mockEdgeData
} from './mock-data';

const SPORTSDATA_API_KEY = process.env.SPORTSDATA_API_KEY;
const SPORTSDATA_BASE_URL = process.env.SPORTSDATA_BASE_URL || 'https://api.sportsdata.io';

export interface SportsDataGame {
  GameID: number;
  Season: number;
  Week?: number;
  Day: string;
  DateTime: string;
  Status: string;
  HomeTeam: string;
  AwayTeam: string;
  HomeTeamScore?: number;
  AwayTeamScore?: number;
  Stadium?: string;
  Channel?: string;
  Weather?: {
    Temperature?: number;
    Humidity?: number;
    WindSpeed?: number;
    WindDirection?: string;
    Condition?: string;
  };
}

export interface SportsDataPlayer {
  PlayerID: number;
  Name: string;
  Team: string;
  Position: string;
  Jersey?: number;
  Height?: string;
  Weight?: number;
  Status: string;
}

export interface SportsDataStats {
  PlayerID: number;
  Name: string;
  Team: string;
  Position: string;
  [key: string]: any; // Sport-specific stats
}

class SportsDataAdapter {
  private apiKey: string;
  private baseUrl: string;
  private useRealAPI: boolean;

  constructor() {
    this.apiKey = SPORTSDATA_API_KEY || '';
    this.baseUrl = SPORTSDATA_BASE_URL;
    this.useRealAPI = !!SPORTSDATA_API_KEY;
    
    if (!SPORTSDATA_API_KEY) {
      console.warn('SPORTSDATA_API_KEY not found. Using comprehensive mock data.');
    } else {
      console.log('SportsData.io API initialized with key:', this.apiKey.substring(0, 8) + '...');
    }
  }

  private async makeRequest<T>(endpoint: string): Promise<T | null> {
    if (!this.useRealAPI) {
      return null; // Will trigger mock data fallback
    }

    try {
      const url = `${this.baseUrl}${endpoint}`;
      console.log(`Making SportsData.io API request: ${url}`);
      
      const response = await axios.get<T>(url, {
        params: { key: this.apiKey },
        timeout: 10000,
      });

      return response.data;
    } catch (error) {
      console.error('SportsData.io API error:', error);
      if (axios.isAxiosError(error)) {
        console.error('Response status:', error.response?.status);
        console.error('Response data:', error.response?.data);
      }
      return null; // Will trigger mock data fallback
    }
  }

  // MLB Methods
  async getMLBGames(date?: string): Promise<SportsDataGame[]> {
    const dateStr = date || new Date().toISOString().split('T')[0];
    const cacheKey = cache.getSlateKey('mlb', dateStr);
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const games = await this.makeRequest<SportsDataGame[]>(`/v3/mlb/scores/json/GamesByDate/${dateStr}`);
        
        if (games && games.length > 0) {
          console.log(`Retrieved ${games.length} MLB games from API`);
          return games;
        }
        
        console.log('Using mock MLB games data');
        return mockMLBGames;
      },
      { ttl: CACHE_TTL.GAME_DATA }
    );
  }

  async getMLBPlayers(team?: string): Promise<SportsDataPlayer[]> {
    const cacheKey = `mlb_players_${team || 'all'}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const endpoint = team 
          ? `/v3/mlb/scores/json/Players/${team}`
          : '/v3/mlb/scores/json/Players';
        const players = await this.makeRequest<SportsDataPlayer[]>(endpoint);
        
        if (players && players.length > 0) {
          console.log(`Retrieved ${players.length} MLB players from API`);
          return players;
        }
        
        console.log('Using mock MLB players data');
        return team ? mockMLBPlayers.filter(p => p.Team === team) : mockMLBPlayers;
      },
      { ttl: CACHE_TTL.PLAYER_STATS }
    );
  }

  async getMLBPlayerStats(season: number = new Date().getFullYear()): Promise<SportsDataStats[]> {
    const cacheKey = `mlb_stats_${season}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const stats = await this.makeRequest<SportsDataStats[]>(`/v3/mlb/stats/json/PlayerSeasonStats/${season}`);
        
        if (stats && stats.length > 0) {
          console.log(`Retrieved ${stats.length} MLB player stats from API`);
          return stats;
        }
        
        console.log('Using mock MLB stats data');
        return mockMLBStats;
      },
      { ttl: CACHE_TTL.PLAYER_STATS }
    );
  }

  // NFL Methods
  async getNFLGames(season: number = new Date().getFullYear(), week?: number): Promise<SportsDataGame[]> {
    const currentWeek = week || this.getCurrentNFLWeek();
    const cacheKey = cache.getSlateKey('nfl', `${season}_${currentWeek}`);
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const games = await this.makeRequest<SportsDataGame[]>(`/v3/nfl/scores/json/ScoresByWeek/${season}REG/${currentWeek}`);
        
        if (games && games.length > 0) {
          console.log(`Retrieved ${games.length} NFL games from API`);
          return games;
        }
        
        console.log('Using mock NFL games data');
        return mockNFLGames;
      },
      { ttl: CACHE_TTL.GAME_DATA }
    );
  }

  async getNFLPlayers(team?: string): Promise<SportsDataPlayer[]> {
    const cacheKey = `nfl_players_${team || 'all'}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const endpoint = team 
          ? `/v3/nfl/scores/json/Players/${team}`
          : '/v3/nfl/scores/json/Players';
        const players = await this.makeRequest<SportsDataPlayer[]>(endpoint);
        
        if (players && players.length > 0) {
          console.log(`Retrieved ${players.length} NFL players from API`);
          return players;
        }
        
        console.log('Using mock NFL players data');
        return team ? mockNFLPlayers.filter(p => p.Team === team) : mockNFLPlayers;
      },
      { ttl: CACHE_TTL.PLAYER_STATS }
    );
  }

  // NBA Methods
  async getNBAGames(date?: string): Promise<SportsDataGame[]> {
    const dateStr = date || new Date().toISOString().split('T')[0];
    const cacheKey = cache.getSlateKey('nba', dateStr);
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const games = await this.makeRequest<SportsDataGame[]>(`/v3/nba/scores/json/GamesByDate/${dateStr}`);
        
        if (games && games.length > 0) {
          console.log(`Retrieved ${games.length} NBA games from API`);
          return games;
        }
        
        console.log('Using mock NBA games data');
        return mockNBAGames;
      },
      { ttl: CACHE_TTL.GAME_DATA }
    );
  }

  async getNBAPlayers(team?: string): Promise<SportsDataPlayer[]> {
    const cacheKey = `nba_players_${team || 'all'}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        const endpoint = team 
          ? `/v3/nba/scores/json/Players/${team}`
          : '/v3/nba/scores/json/Players';
        const players = await this.makeRequest<SportsDataPlayer[]>(endpoint);
        
        if (players && players.length > 0) {
          console.log(`Retrieved ${players.length} NBA players from API`);
          return players;
        }
        
        console.log('Using mock NBA players data');
        return team ? mockNBAPlayers.filter(p => p.Team === team) : mockNBAPlayers;
      },
      { ttl: CACHE_TTL.PLAYER_STATS }
    );
  }

  // Get mock edge data for demonstration
  async getEdgeData(sport: string): Promise<any[]> {
    const sportKey = sport.toLowerCase() as keyof typeof mockEdgeData;
    return mockEdgeData[sportKey] || [];
  }

  // Utility Methods
  private getCurrentNFLWeek(): number {
    // Simple logic to determine current NFL week
    const now = new Date();
    const month = now.getMonth() + 1; // 1-12
    
    if (month >= 9 && month <= 12) {
      // Regular season (September - December)
      const weekOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 8, 1).getTime()) / (7 * 24 * 60 * 60 * 1000));
      return Math.min(Math.max(weekOfYear + 1, 1), 18);
    } else if (month === 1) {
      // Playoffs (January)
      return 19; // Wild Card week
    }
    
    return 1; // Default to week 1
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    if (!this.useRealAPI) {
      return true; // Mock data is always "healthy"
    }

    try {
      // Try a simple API call to check connectivity
      const result = await this.makeRequest<any>('/v3/mlb/scores/json/AreAnyGamesInProgress');
      return result !== null;
    } catch (error) {
      console.error('SportsData.io health check failed:', error);
      return false;
    }
  }

  // Get API usage/status
  async getAPIStatus(): Promise<{ healthy: boolean; hasKey: boolean; usingMockData: boolean; lastCheck: string }> {
    const healthy = await this.healthCheck();
    return {
      healthy,
      hasKey: !!this.apiKey,
      usingMockData: !this.useRealAPI || !healthy,
      lastCheck: new Date().toISOString(),
    };
  }

  // ==================== ODDS & BETTING DATA ====================
  async getGameOdds(sport: string, gameId: number): Promise<any[]> {
    const cacheKey = `odds_${sport}_${gameId}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        try {
          let endpoint = '';
          switch (sport.toLowerCase()) {
            case 'mlb':
              endpoint = `/v3/mlb/odds/json/GameOddsByGameID/${gameId}`;
              break;
            case 'nfl':
              endpoint = `/v3/nfl/odds/json/GameOddsByGameID/${gameId}`;
              break;
            case 'nba':
              endpoint = `/v3/nba/odds/json/GameOddsByGameID/${gameId}`;
              break;
            default:
              throw new Error(`Unsupported sport: ${sport}`);
          }
          
          const odds = await this.makeRequest<any[]>(endpoint);
          if (odds && odds.length > 0) {
            console.log(`Retrieved odds for ${sport} game ${gameId}`);
            return odds;
          }
        } catch (error) {
          console.warn(`Could not fetch odds for ${sport} game ${gameId}:`, error);
        }
        
        // Return mock odds data
        return this.getMockOdds(sport);
      },
      { ttl: CACHE_TTL.ODDS }
    );
  }

  async getPlayerProps(sport: string, gameId: number): Promise<any[]> {
    const cacheKey = `props_${sport}_${gameId}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        try {
          let endpoint = '';
          switch (sport.toLowerCase()) {
            case 'mlb':
              endpoint = `/v3/mlb/odds/json/PlayerPropsByGameID/${gameId}`;
              break;
            case 'nfl':
              endpoint = `/v3/nfl/odds/json/PlayerPropsByGameID/${gameId}`;
              break;
            case 'nba':
              endpoint = `/v3/nba/odds/json/PlayerPropsByGameID/${gameId}`;
              break;
            default:
              throw new Error(`Unsupported sport: ${sport}`);
          }
          
          const props = await this.makeRequest<any[]>(endpoint);
          if (props && props.length > 0) {
            console.log(`Retrieved ${props.length} player props for ${sport} game ${gameId}`);
            return props;
          }
        } catch (error) {
          console.warn(`Could not fetch player props for ${sport} game ${gameId}:`, error);
        }
        
        // Return mock props data
        return this.getMockPlayerProps(sport);
      },
      { ttl: CACHE_TTL.ODDS }
    );
  }

  // ==================== INJURY REPORTS ====================
  async getInjuryReports(sport: string): Promise<any[]> {
    const cacheKey = `injuries_${sport}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        try {
          let endpoint = '';
          switch (sport.toLowerCase()) {
            case 'mlb':
              endpoint = '/v3/mlb/scores/json/DLPlayers';
              break;
            case 'nfl':
              endpoint = '/v3/nfl/scores/json/Injuries';
              break;
            case 'nba':
              endpoint = '/v3/nba/scores/json/Injuries';
              break;
            default:
              throw new Error(`Unsupported sport: ${sport}`);
          }
          
          const injuries = await this.makeRequest<any[]>(endpoint);
          if (injuries && injuries.length > 0) {
            console.log(`Retrieved ${injuries.length} injury reports for ${sport}`);
            return injuries;
          }
        } catch (error) {
          console.warn(`Could not fetch injury reports for ${sport}:`, error);
        }
        
        // Return mock injury data
        return this.getMockInjuries(sport);
      },
      { ttl: CACHE_TTL.INJURIES }
    );
  }

  // ==================== WEATHER DATA ====================
  async getGameWeather(sport: string, gameId: number): Promise<any> {
    const cacheKey = `weather_${sport}_${gameId}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        try {
          let endpoint = '';
          switch (sport.toLowerCase()) {
            case 'mlb':
              endpoint = `/v3/mlb/scores/json/GamesByDate/${new Date().toISOString().split('T')[0]}`;
              break;
            case 'nfl':
              endpoint = `/v3/nfl/scores/json/ScoresByWeek/${new Date().getFullYear()}/${this.getCurrentNFLWeek()}`;
              break;
            case 'nba':
              // NBA games are mostly indoors, less weather dependent
              return { indoor: true, temperature: 72, conditions: 'Controlled Environment' };
            default:
              throw new Error(`Unsupported sport: ${sport}`);
          }
          
          const games = await this.makeRequest<any[]>(endpoint);
          const gameData = games?.find(g => g.GameID === gameId);
          
          if (gameData && gameData.Weather) {
            console.log(`Retrieved weather data for ${sport} game ${gameId}`);
            return gameData.Weather;
          }
        } catch (error) {
          console.warn(`Could not fetch weather for ${sport} game ${gameId}:`, error);
        }
        
        // Return mock weather data
        return this.getMockWeather();
      },
      { ttl: CACHE_TTL.WEATHER }
    );
  }

  // ==================== LIVE SCORES & UPDATES ====================
  async getLiveScores(sport: string): Promise<any[]> {
    const cacheKey = `live_scores_${sport}`;
    
    return await cache.getOrSet(
      cacheKey,
      async () => {
        try {
          let endpoint = '';
          switch (sport.toLowerCase()) {
            case 'mlb':
              endpoint = '/v3/mlb/scores/json/AreAnyGamesInProgress';
              break;
            case 'nfl':
              endpoint = '/v3/nfl/scores/json/AreAnyGamesInProgress';
              break;
            case 'nba':
              endpoint = '/v3/nba/scores/json/AreAnyGamesInProgress';
              break;
            default:
              throw new Error(`Unsupported sport: ${sport}`);
          }
          
          const liveGames = await this.makeRequest<any[]>(endpoint);
          if (liveGames) {
            console.log(`Retrieved live scores for ${sport}`);
            return Array.isArray(liveGames) ? liveGames : [liveGames];
          }
        } catch (error) {
          console.warn(`Could not fetch live scores for ${sport}:`, error);
        }
        
        return [];
      },
      { ttl: 30 } // Very short TTL for live data
    );
  }

  // ==================== MOCK DATA METHODS ====================
  private getMockOdds(sport: string): any[] {
    return [
      {
        GameID: 12345,
        Sportsbook: 'DraftKings',
        HomeTeamMoneyLine: -150,
        AwayTeamMoneyLine: 130,
        OverUnder: 8.5,
        OverPayout: -110,
        UnderPayout: -110,
        HomeTeamSpread: -1.5,
        AwayTeamSpread: 1.5,
        HomeTeamSpreadPayout: -110,
        AwayTeamSpreadPayout: -110,
        Updated: new Date().toISOString()
      }
    ];
  }

  private getMockPlayerProps(sport: string): any[] {
    return [
      {
        PlayerID: 123,
        PlayerName: 'Mike Trout',
        PropType: 'Hits',
        Line: 1.5,
        OverPayout: -120,
        UnderPayout: 100,
        Sportsbook: 'DraftKings',
        Updated: new Date().toISOString()
      },
      {
        PlayerID: 456,
        PlayerName: 'Aaron Judge',
        PropType: 'Total Bases',
        Line: 2.5,
        OverPayout: 110,
        UnderPayout: -130,
        Sportsbook: 'FanDuel',
        Updated: new Date().toISOString()
      }
    ];
  }

  private getMockInjuries(sport: string): any[] {
    return [
      {
        PlayerID: 789,
        PlayerName: 'Clayton Kershaw',
        Team: 'LAD',
        Position: 'P',
        InjuryStatus: 'Day-to-Day',
        InjuryBodyPart: 'Shoulder',
        InjuryStartDate: '2024-08-20',
        Updated: new Date().toISOString()
      }
    ];
  }

  private getMockWeather(): any {
    return {
      Temperature: 75,
      Humidity: 60,
      WindSpeed: 8,
      WindDirection: 'SW',
      Condition: 'Clear',
      Updated: new Date().toISOString()
    };
  }
}

export const sportsDataAdapter = new SportsDataAdapter();

