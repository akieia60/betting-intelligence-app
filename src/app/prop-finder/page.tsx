'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';

interface PropData {
  id: string;
  player: string;
  team: string;
  position: string;
  prop: string;
  line: number;
  edge: number;
  confidence: number;
  gameTime: string;
  opponent: string;
  venue: string;
  weather?: string;
}

export default function PropFinderPage() {
  const [selectedSport, setSelectedSport] = useState<'mlb' | 'nfl' | 'nba'>('mlb');
  const [props, setProps] = useState<PropData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    minEdge: 0.6,
    minConfidence: 0.7,
    position: 'all',
    propType: 'all'
  });

  useEffect(() => {
    loadProps();
  }, [selectedSport, filters]);

  const loadProps = async () => {
    setLoading(true);
    try {
      // Mock data for demonstration
      const mockProps: PropData[] = [
        {
          id: '1',
          player: 'Aaron Judge',
          team: 'NYY',
          position: 'OF',
          prop: 'Home Runs',
          line: 0.5,
          edge: 0.89,
          confidence: 0.87,
          gameTime: '7:05 PM',
          opponent: 'BOS',
          venue: 'Yankee Stadium',
          weather: '78°F, Clear'
        },
        {
          id: '2',
          player: 'Mookie Betts',
          team: 'LAD',
          position: 'OF',
          prop: 'Total Bases',
          line: 1.5,
          edge: 0.78,
          confidence: 0.75,
          gameTime: '10:10 PM',
          opponent: 'SF',
          venue: 'Dodger Stadium',
          weather: '82°F, Clear'
        },
        {
          id: '3',
          player: 'Jose Altuve',
          team: 'HOU',
          position: '2B',
          prop: 'Hits',
          line: 0.5,
          edge: 0.72,
          confidence: 0.81,
          gameTime: '8:10 PM',
          opponent: 'TEX',
          venue: 'Minute Maid Park',
          weather: '85°F, Dome'
        }
      ];

      // Filter based on current filters
      const filteredProps = mockProps.filter(prop => 
        prop.edge >= filters.minEdge && 
        prop.confidence >= filters.minConfidence &&
        (filters.position === 'all' || prop.position === filters.position)
      );

      setProps(filteredProps);
    } catch (error) {
      console.error('Error loading props:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEdgeColor = (edge: number) => {
    if (edge >= 0.8) return 'text-green-600 bg-green-50';
    if (edge >= 0.7) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.7) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Prop Finder</h1>
          <p className="text-gray-600">Find the best betting props with edge calculations</p>
        </div>

        {/* Sport Selector */}
        <div className="mb-6">
          <div className="flex space-x-4">
            {(['mlb', 'nfl', 'nba'] as const).map((sport) => (
              <button
                key={sport}
                onClick={() => setSelectedSport(sport)}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  selectedSport === sport
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                }`}
              >
                {sport.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Min Edge Score
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={filters.minEdge}
                onChange={(e) => setFilters({...filters, minEdge: parseFloat(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{filters.minEdge.toFixed(1)}</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Min Confidence
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={filters.minConfidence}
                onChange={(e) => setFilters({...filters, minConfidence: parseFloat(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{filters.minConfidence.toFixed(1)}</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Position
              </label>
              <select
                value={filters.position}
                onChange={(e) => setFilters({...filters, position: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Positions</option>
                <option value="OF">Outfield</option>
                <option value="IF">Infield</option>
                <option value="P">Pitcher</option>
                <option value="C">Catcher</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prop Type
              </label>
              <select
                value={filters.propType}
                onChange={(e) => setFilters({...filters, propType: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Props</option>
                <option value="hitting">Hitting</option>
                <option value="pitching">Pitching</option>
                <option value="fielding">Fielding</option>
              </select>
            </div>
          </div>
        </div>

        {/* Props Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Top Props - {selectedSport.toUpperCase()}
            </h3>
          </div>
          
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-500">Loading props...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Player
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Prop
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Line
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Edge
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Confidence
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Game Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {props.map((prop) => (
                    <tr key={prop.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {prop.player}
                            </div>
                            <div className="text-sm text-gray-500">
                              {prop.team} - {prop.position}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{prop.prop}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{prop.line}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getEdgeColor(prop.edge)}`}>
                          {(prop.edge * 100).toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-sm font-medium ${getConfidenceColor(prop.confidence)}`}>
                          {(prop.confidence * 100).toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          vs {prop.opponent} - {prop.gameTime}
                        </div>
                        <div className="text-sm text-gray-500">
                          {prop.venue}
                        </div>
                        {prop.weather && (
                          <div className="text-xs text-gray-400">
                            {prop.weather}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button className="text-blue-600 hover:text-blue-900 mr-3">
                          View Details
                        </button>
                        <button className="text-green-600 hover:text-green-900">
                          Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Total Props</h4>
            <p className="text-3xl font-bold text-blue-600">{props.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Avg Edge</h4>
            <p className="text-3xl font-bold text-green-600">
              {props.length > 0 ? ((props.reduce((sum, p) => sum + p.edge, 0) / props.length) * 100).toFixed(0) : 0}%
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-2">High Confidence</h4>
            <p className="text-3xl font-bold text-purple-600">
              {props.filter(p => p.confidence >= 0.8).length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

