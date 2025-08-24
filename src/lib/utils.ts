import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatScore(score: number, decimals: number = 2): string {
  return score.toFixed(decimals);
}

export function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function getEdgeColor(score: number): string {
  if (score >= 0.8) return 'text-green-600 bg-green-50';
  if (score >= 0.7) return 'text-blue-600 bg-blue-50';
  if (score >= 0.6) return 'text-yellow-600 bg-yellow-50';
  return 'text-gray-600 bg-gray-50';
}

export function getEdgeBadgeColor(score: number): string {
  if (score >= 0.8) return 'bg-green-100 text-green-800';
  if (score >= 0.7) return 'bg-blue-100 text-blue-800';
  if (score >= 0.6) return 'bg-yellow-100 text-yellow-800';
  return 'bg-gray-100 text-gray-800';
}

export function getSportIcon(sport: string): string {
  switch (sport.toUpperCase()) {
    case 'MLB': return '⚾';
    case 'NFL': return '🏈';
    case 'NBA': return '🏀';
    default: return '🏆';
  }
}

export function getPositionColor(position: string, sport: string): string {
  const sportUpper = sport.toUpperCase();
  
  if (sportUpper === 'MLB') {
    if (position === 'P') return 'bg-purple-100 text-purple-800';
    if (['C', '1B', '2B', '3B', 'SS'].includes(position)) return 'bg-blue-100 text-blue-800';
    if (position === 'OF') return 'bg-green-100 text-green-800';
  } else if (sportUpper === 'NFL') {
    if (position === 'QB') return 'bg-purple-100 text-purple-800';
    if (['RB', 'FB'].includes(position)) return 'bg-green-100 text-green-800';
    if (['WR', 'TE'].includes(position)) return 'bg-blue-100 text-blue-800';
    if (['K', 'P'].includes(position)) return 'bg-yellow-100 text-yellow-800';
  } else if (sportUpper === 'NBA') {
    if (['PG', 'SG'].includes(position)) return 'bg-blue-100 text-blue-800';
    if (['SF', 'PF'].includes(position)) return 'bg-green-100 text-green-800';
    if (position === 'C') return 'bg-purple-100 text-purple-800';
  }
  
  return 'bg-gray-100 text-gray-800';
}

