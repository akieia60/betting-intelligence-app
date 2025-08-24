'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn, getSportIcon } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { 
  Target, 
  TrendingUp, 
  Users, 
  BarChart3, 
  Settings, 
  RefreshCw,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';

const sports = [
  { name: 'MLB', path: '/mlb', icon: '⚾' },
  { name: 'NFL', path: '/nfl', icon: '🏈' },
  { name: 'NBA', path: '/nba', icon: '🏀' },
];

const mainNavItems = [
  { name: 'Dashboard', path: '/', icon: BarChart3 },
  { name: 'Prop Finder', path: '/prop-finder', icon: Target },
  { name: 'Elite Players', path: '/elite-players', icon: TrendingUp },
  { name: 'Attack Board', path: '/attack-board', icon: Users },
];

export function Navigation() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActivePath = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:bg-gray-900 lg:text-white">
        <div className="flex items-center justify-center h-16 bg-gray-800">
          <h1 className="text-xl font-bold">Betting Intel</h1>
        </div>
        
        {/* Sports Selector */}
        <div className="px-4 py-4 border-b border-gray-700">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Sports
          </h2>
          <div className="space-y-1">
            {sports.map((sport) => (
              <Link
                key={sport.name}
                href={sport.path}
                className={cn(
                  'flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors',
                  isActivePath(sport.path)
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                )}
              >
                <span className="mr-3 text-lg">{sport.icon}</span>
                {sport.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Main Navigation */}
        <div className="flex-1 px-4 py-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Navigation
          </h2>
          <div className="space-y-1">
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={cn(
                    'flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    isActivePath(item.path)
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  )}
                >
                  <Icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="px-4 py-4 border-t border-gray-700">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            <RefreshCw className="mr-3 h-4 w-4" />
            Refresh Data
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-300 hover:bg-gray-700 hover:text-white mt-1"
          >
            <Settings className="mr-3 h-4 w-4" />
            Settings
          </Button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <div className="lg:hidden">
        {/* Mobile Header */}
        <div className="flex items-center justify-between h-16 px-4 bg-gray-900 text-white">
          <h1 className="text-xl font-bold">Betting Intel</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-white hover:bg-gray-700"
          >
            {isMobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setIsMobileMenuOpen(false)} />
            <div className="fixed top-0 left-0 w-64 h-full bg-gray-900 text-white">
              <div className="flex items-center justify-between h-16 px-4 bg-gray-800">
                <h1 className="text-xl font-bold">Betting Intel</h1>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-white hover:bg-gray-700"
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>

              {/* Mobile Sports Selector */}
              <div className="px-4 py-4 border-b border-gray-700">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Sports
                </h2>
                <div className="space-y-1">
                  {sports.map((sport) => (
                    <Link
                      key={sport.name}
                      href={sport.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors',
                        isActivePath(sport.path)
                          ? 'bg-gray-800 text-white'
                          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      )}
                    >
                      <span className="mr-3 text-lg">{sport.icon}</span>
                      {sport.name}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Mobile Main Navigation */}
              <div className="px-4 py-4">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Navigation
                </h2>
                <div className="space-y-1">
                  {mainNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        href={item.path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          'flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors',
                          isActivePath(item.path)
                            ? 'bg-gray-800 text-white'
                            : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        )}
                      >
                        <Icon className="mr-3 h-5 w-5" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

