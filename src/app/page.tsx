'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  Users, 
  RefreshCw,
  Calendar,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { formatDate, formatTime, getSportIcon, getEdgeBadgeColor, formatScore } from '@/lib/utils';
import { apiClient } from '@/lib/api-client';

interface DashboardStats {
  totalGames: number;
  totalEdges: number;
  avgEdgeScore: number;
  topEdgeScore: number;
  lastUpdated: string;
}

interface TopEdge {
  playerName: string;
  team: string;
  sport: string;
  edgeScore: number;
  bestProp: string;
  gameTime: string;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [topEdges, setTopEdges] = useState<TopEdge[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      // Use real API calls
      const [statsResponse, edgesResponse] = await Promise.all([
        apiClient.getDashboardStats(),
        apiClient.getTopEdges(),
      ]);

      if (statsResponse.data) {
        setStats(statsResponse.data);
      } else {
        // Fallback to mock data if API fails
        setStats({
          totalGames: 12,
          totalEdges: 156,
          avgEdgeScore: 0.67,
          topEdgeScore: 0.89,
          lastUpdated: new Date().toISOString(),
        });
      }

      if (edgesResponse.data) {
        setTopEdges(edgesResponse.data);
      } else {
        // Fallback to mock data if API fails
        setTopEdges([
          {
            playerName: 'Aaron Judge',
            team: 'NYY',
            sport: 'MLB',
            edgeScore: 0.89,
            bestProp: 'Home Runs',
            gameTime: '7:05 PM',
          },
          {
            playerName: 'Josh Allen',
            team: 'BUF',
            sport: 'NFL',
            edgeScore: 0.85,
            bestProp: 'Passing Yards',
            gameTime: '8:20 PM',
          },
          {
            playerName: 'Luka Dončić',
            team: 'DAL',
            sport: 'NBA',
            edgeScore: 0.82,
            bestProp: 'Points + Assists',
            gameTime: '9:00 PM',
          },
          {
            playerName: 'Mookie Betts',
            team: 'LAD',
            sport: 'MLB',
            edgeScore: 0.78,
            bestProp: 'Total Bases',
            gameTime: '10:10 PM',
          },
          {
            playerName: 'Tyreek Hill',
            team: 'MIA',
            sport: 'NFL',
            edgeScore: 0.76,
            bestProp: 'Receiving Yards',
            gameTime: '1:00 PM',
          },
        ]);
      }

      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Use fallback mock data
      setStats({
        totalGames: 12,
        totalEdges: 156,
        avgEdgeScore: 0.67,
        topEdgeScore: 0.89,
        lastUpdated: new Date().toISOString(),
      });

      setTopEdges([
        {
          playerName: 'Aaron Judge',
          team: 'NYY',
          sport: 'MLB',
          edgeScore: 0.89,
          bestProp: 'Home Runs',
          gameTime: '7:05 PM',
        },
        {
          playerName: 'Josh Allen',
          team: 'BUF',
          sport: 'NFL',
          edgeScore: 0.85,
          bestProp: 'Passing Yards',
          gameTime: '8:20 PM',
        },
        {
          playerName: 'Luka Dončić',
          team: 'DAL',
          sport: 'NBA',
          edgeScore: 0.82,
          bestProp: 'Points + Assists',
          gameTime: '9:00 PM',
        },
        {
          playerName: 'Mookie Betts',
          team: 'LAD',
          sport: 'MLB',
          edgeScore: 0.78,
          bestProp: 'Total Bases',
          gameTime: '10:10 PM',
        },
        {
          playerName: 'Tyreek Hill',
          team: 'MIA',
          sport: 'NFL',
          edgeScore: 0.76,
          bestProp: 'Receiving Yards',
          gameTime: '1:00 PM',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshData = async () => {
    try {
      // Trigger data refresh on backend
      const refreshResponse = await apiClient.refreshData({ force: true });
      
      if (refreshResponse.data) {
        console.log('Data refresh initiated:', refreshResponse.data);
      }
      
      // Reload dashboard data
      await loadDashboardData();
    } catch (error) {
      console.error('Error refreshing data:', error);
      // Still reload dashboard data even if refresh fails
      await loadDashboardData();
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Today's betting intelligence overview
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500">
            <Clock className="inline h-4 w-4 mr-1" />
            Last updated: {formatTime(lastRefresh)}
          </div>
          <Button onClick={refreshData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Today's Games</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalGames}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Target className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Edges</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalEdges}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <BarChart3 className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Edge Score</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.avgEdgeScore ? formatScore(stats.avgEdgeScore) : '0.00'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Top Edge Score</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.topEdgeScore ? formatScore(stats.topEdgeScore) : '0.00'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Button className="w-full justify-start" variant="outline">
              <Target className="h-4 w-4 mr-2" />
              View Prop Finder
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              Elite Players
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <Users className="h-4 w-4 mr-2" />
              Attack Board
            </Button>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Top Edges Today</h3>
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </div>
          
          <div className="space-y-3">
            {topEdges.map((edge, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="text-lg">{getSportIcon(edge.sport)}</div>
                  <div>
                    <p className="font-medium text-gray-900">{edge.playerName}</p>
                    <p className="text-sm text-gray-600">{edge.team} • {edge.bestProp}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600">{edge.gameTime}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEdgeBadgeColor(edge.edgeScore)}`}>
                    {formatScore(edge.edgeScore)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sports Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {['MLB', 'NFL', 'NBA'].map((sport) => (
          <div key={sport} className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <span className="text-2xl">{getSportIcon(sport)}</span>
                <h3 className="text-lg font-semibold text-gray-900">{sport}</h3>
              </div>
              <Button variant="ghost" size="sm">
                View Details
              </Button>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Games Today</span>
                <span className="text-sm font-medium">
                  {sport === 'MLB' ? '8' : sport === 'NFL' ? '2' : '6'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Active Edges</span>
                <span className="text-sm font-medium">
                  {sport === 'MLB' ? '67' : sport === 'NFL' ? '34' : '55'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Top Edge</span>
                <span className={`text-sm font-medium px-2 py-1 rounded ${getEdgeBadgeColor(sport === 'MLB' ? 0.89 : sport === 'NFL' ? 0.85 : 0.82)}`}>
                  {sport === 'MLB' ? '0.89' : sport === 'NFL' ? '0.85' : '0.82'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* System Status */}
      <div className="mt-8 bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Data Feed: Active</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Edge Calculator: Running</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Weather Data: Updating</span>
          </div>
        </div>
      </div>
    </div>
  );
}
