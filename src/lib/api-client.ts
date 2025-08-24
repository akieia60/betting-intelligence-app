const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  status: number;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          error: data.error || 'An error occurred',
          status: response.status,
        };
      }

      return {
        data,
        status: response.status,
      };
    } catch (error) {
      console.error('API request failed:', error);
      return {
        error: error instanceof Error ? error.message : 'Network error',
        status: 500,
      };
    }
  }

  // Dashboard APIs
  async getDashboardStats(): Promise<ApiResponse<any>> {
    // For now, we'll aggregate data from multiple endpoints
    try {
      const [mlbSlate, nflSlate, nbaSlate] = await Promise.all([
        this.getSlate('mlb'),
        this.getSlate('nfl'),
        this.getSlate('nba'),
      ]);

      const totalGames = 
        (mlbSlate.data?.slate?.games?.length || 0) +
        (nflSlate.data?.slate?.games?.length || 0) +
        (nbaSlate.data?.slate?.games?.length || 0);

      const totalEdges = 
        (mlbSlate.data?.slate?.summary?.totalEdges || 0) +
        (nflSlate.data?.slate?.summary?.totalEdges || 0) +
        (nbaSlate.data?.slate?.summary?.totalEdges || 0);

      const avgEdgeScore = totalEdges > 0 ? 
        ((mlbSlate.data?.slate?.summary?.avgEdgeScore || 0) +
         (nflSlate.data?.slate?.summary?.avgEdgeScore || 0) +
         (nbaSlate.data?.slate?.summary?.avgEdgeScore || 0)) / 3 : 0;

      const topEdgeScore = Math.max(
        mlbSlate.data?.slate?.summary?.avgEdgeScore || 0,
        nflSlate.data?.slate?.summary?.avgEdgeScore || 0,
        nbaSlate.data?.slate?.summary?.avgEdgeScore || 0
      );

      return {
        data: {
          totalGames,
          totalEdges,
          avgEdgeScore,
          topEdgeScore,
          lastUpdated: new Date().toISOString(),
          sports: {
            mlb: mlbSlate.data?.slate?.summary,
            nfl: nflSlate.data?.slate?.summary,
            nba: nbaSlate.data?.slate?.summary,
          },
        },
        status: 200,
      };
    } catch (error) {
      return {
        error: 'Failed to load dashboard stats',
        status: 500,
      };
    }
  }

  async getTopEdges(): Promise<ApiResponse<any[]>> {
    try {
      const [mlbElite, nflElite, nbaElite] = await Promise.all([
        this.getElitePlayers('mlb', { limit: 5 }),
        this.getElitePlayers('nfl', { limit: 5 }),
        this.getElitePlayers('nba', { limit: 5 }),
      ]);

      const allEdges = [
        ...(mlbElite.data?.elitePlayers?.topOverall || []),
        ...(nflElite.data?.elitePlayers?.topOverall || []),
        ...(nbaElite.data?.elitePlayers?.topOverall || []),
      ];

      // Sort by edge score and take top 10
      const topEdges = allEdges
        .sort((a, b) => b.edgeScore - a.edgeScore)
        .slice(0, 10)
        .map(edge => ({
          playerName: edge.playerName,
          team: edge.team,
          sport: mlbElite.data?.sport || nflElite.data?.sport || nbaElite.data?.sport,
          edgeScore: edge.edgeScore,
          bestProp: edge.bestProp,
          gameTime: new Date(edge.gameDate).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          }),
        }));

      return {
        data: topEdges,
        status: 200,
      };
    } catch (error) {
      return {
        error: 'Failed to load top edges',
        status: 500,
      };
    }
  }

  // Sport-specific APIs
  async getSlate(sport: string, date?: string): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    
    const endpoint = `/api/${sport}/slate${params.toString() ? `?${params.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getGame(sport: string, gameId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/${sport}/game/${gameId}`);
  }

  async getElitePlayers(sport: string, filters: {
    date?: string;
    limit?: number;
    minEdgeScore?: number;
    minConfidence?: number;
    position?: string;
    propType?: string;
  } = {}): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });

    const endpoint = `/api/${sport}/elite-players${params.toString() ? `?${params.toString()}` : ''}`;
    return this.request(endpoint);
  }

  async getExploits(sport: string, filters: {
    date?: string;
    minExploitScore?: number;
    unit?: string;
    weakness?: string;
  } = {}): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });

    const endpoint = `/api/${sport}/exploits${params.toString() ? `?${params.toString()}` : ''}`;
    return this.request(endpoint);
  }

  // Data refresh APIs
  async refreshData(options: {
    sport?: string;
    types?: string[];
    force?: boolean;
  } = {}): Promise<ApiResponse<any>> {
    return this.request('/api/refresh', {
      method: 'POST',
      body: JSON.stringify(options),
    });
  }

  async getRefreshStatus(sport?: string): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    if (sport) params.append('sport', sport);
    
    const endpoint = `/api/refresh${params.toString() ? `?${params.toString()}` : ''}`;
    return this.request(endpoint);
  }

  // Utility methods
  async healthCheck(): Promise<ApiResponse<{ status: string; timestamp: string }>> {
    return this.request('/api/health');
  }
}

export const apiClient = new ApiClient();

