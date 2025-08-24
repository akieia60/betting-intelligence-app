import axios from 'axios';
import { cache, CACHE_TTL } from '../cache';

export interface InjuryReport {
  playerId: string;
  playerName: string;
  team: string;
  position: string;
  sport: 'MLB' | 'NFL' | 'NBA';
  injuryType: string;
  bodyPart: string;
  status: 'out' | 'doubtful' | 'questionable' | 'probable' | 'healthy';
  severity: 'minor' | 'moderate' | 'major';
  expectedReturn?: Date;
  description: string;
  lastUpdated: Date;
}

export interface TeamInjuryReport {
  team: string;
  sport: 'MLB' | 'NFL' | 'NBA';
  injuries: InjuryReport[];
  lastUpdated: Date;
}

class InjuryReportAdapter {
  private sportsDataApiKey = process.env.SPORTSDATA_API_KEY;
  private baseUrl = process.env.SPORTSDATA_BASE_URL || 'https://api.sportsdata.io';

  async getTeamInjuries(sport: 'MLB' | 'NFL' | 'NBA', team: string): Promise<InjuryReport[]> {
    const cacheKey = cache.getPlayerKey(sport, `injuries_${team}`);
    
    return cache.getOrSet(
      cacheKey,
      async () => {
        try {
          const injuries = await this.fetchTeamInjuries(sport, team);
          return this.processInjuryData(injuries, sport);
        } catch (error) {
          console.error(`Error fetching injuries for ${sport} ${team}:`, error);
          return this.getFallbackInjuries(sport, team);
        }
      },
      { ttl: CACHE_TTL.PLAYER_STATS, fallback: true }
    );
  }

  async getAllInjuries(sport: 'MLB' | 'NFL' | 'NBA'): Promise<InjuryReport[]> {
    const cacheKey = `injuries:${sport}:all`;
    
    return cache.getOrSet(
      cacheKey,
      async () => {
        try {
          const injuries = await this.fetchAllInjuries(sport);
          return this.processInjuryData(injuries, sport);
        } catch (error) {
          console.error(`Error fetching all injuries for ${sport}:`, error);
          return [];
        }
      },
      { ttl: CACHE_TTL.PLAYER_STATS, fallback: true }
    );
  }

  async getPlayerInjuryStatus(sport: 'MLB' | 'NFL' | 'NBA', playerId: string): Promise<InjuryReport | null> {
    const allInjuries = await this.getAllInjuries(sport);
    return allInjuries.find(injury => injury.playerId === playerId) || null;
  }

  private async fetchTeamInjuries(sport: 'MLB' | 'NFL' | 'NBA', team: string): Promise<any[]> {
    if (!this.sportsDataApiKey) {
      throw new Error('SportsData API key not configured');
    }

    const endpoint = this.getInjuryEndpoint(sport, team);
    const response = await axios.get(`${this.baseUrl}${endpoint}`, {
      params: { key: this.sportsDataApiKey },
      timeout: 10000,
    });

    return response.data || [];
  }

  private async fetchAllInjuries(sport: 'MLB' | 'NFL' | 'NBA'): Promise<any[]> {
    if (!this.sportsDataApiKey) {
      throw new Error('SportsData API key not configured');
    }

    const endpoint = this.getAllInjuriesEndpoint(sport);
    const response = await axios.get(`${this.baseUrl}${endpoint}`, {
      params: { key: this.sportsDataApiKey },
      timeout: 15000,
    });

    return response.data || [];
  }

  private getInjuryEndpoint(sport: 'MLB' | 'NFL' | 'NBA', team: string): string {
    switch (sport) {
      case 'MLB':
        return `/v3/mlb/scores/json/Players/${team}`;
      case 'NFL':
        return `/v3/nfl/scores/json/Players/${team}`;
      case 'NBA':
        return `/v3/nba/scores/json/Players/${team}`;
      default:
        throw new Error(`Unsupported sport: ${sport}`);
    }
  }

  private getAllInjuriesEndpoint(sport: 'MLB' | 'NFL' | 'NBA'): string {
    switch (sport) {
      case 'MLB':
        return '/v3/mlb/scores/json/AreAnyGamesInProgress';
      case 'NFL':
        return '/v3/nfl/scores/json/AreAnyGamesInProgress';
      case 'NBA':
        return '/v3/nba/scores/json/AreAnyGamesInProgress';
      default:
        throw new Error(`Unsupported sport: ${sport}`);
    }
  }

  private processInjuryData(rawData: any[], sport: 'MLB' | 'NFL' | 'NBA'): InjuryReport[] {
    const injuries: InjuryReport[] = [];

    for (const player of rawData) {
      if (player.InjuryStatus && player.InjuryStatus !== 'Healthy') {
        const injury: InjuryReport = {
          playerId: player.PlayerID?.toString() || '',
          playerName: player.Name || '',
          team: player.Team || '',
          position: player.Position || '',
          sport,
          injuryType: this.parseInjuryType(player.InjuryBodyPart),
          bodyPart: player.InjuryBodyPart || 'Unknown',
          status: this.parseInjuryStatus(player.InjuryStatus),
          severity: this.calculateSeverity(player.InjuryStatus, player.InjuryBodyPart),
          description: player.InjuryNotes || `${player.InjuryBodyPart} injury`,
          lastUpdated: new Date(),
        };

        if (player.InjuryStartDate) {
          injury.expectedReturn = this.estimateReturnDate(
            new Date(player.InjuryStartDate),
            injury.severity,
            injury.bodyPart
          );
        }

        injuries.push(injury);
      }
    }

    return injuries;
  }

  private parseInjuryStatus(status: string): InjuryReport['status'] {
    const statusLower = status?.toLowerCase() || '';
    
    if (statusLower.includes('out') || statusLower.includes('ir') || statusLower.includes('disabled')) {
      return 'out';
    }
    if (statusLower.includes('doubtful')) {
      return 'doubtful';
    }
    if (statusLower.includes('questionable') || statusLower.includes('game time')) {
      return 'questionable';
    }
    if (statusLower.includes('probable')) {
      return 'probable';
    }
    
    return 'questionable'; // Default for unknown statuses
  }

  private parseInjuryType(bodyPart: string): string {
    const part = bodyPart?.toLowerCase() || '';
    
    if (part.includes('shoulder') || part.includes('arm') || part.includes('elbow')) {
      return 'Upper Body';
    }
    if (part.includes('back') || part.includes('spine')) {
      return 'Back';
    }
    if (part.includes('leg') || part.includes('knee') || part.includes('ankle') || part.includes('foot')) {
      return 'Lower Body';
    }
    if (part.includes('head') || part.includes('concussion')) {
      return 'Head';
    }
    if (part.includes('hand') || part.includes('wrist') || part.includes('finger')) {
      return 'Hand/Wrist';
    }
    
    return 'General';
  }

  private calculateSeverity(status: string, bodyPart: string): InjuryReport['severity'] {
    const statusLower = status?.toLowerCase() || '';
    const partLower = bodyPart?.toLowerCase() || '';
    
    // Major injuries
    if (statusLower.includes('ir') || statusLower.includes('disabled') || 
        statusLower.includes('season') || partLower.includes('acl') || 
        partLower.includes('achilles') || partLower.includes('concussion')) {
      return 'major';
    }
    
    // Minor injuries
    if (statusLower.includes('probable') || statusLower.includes('day-to-day') ||
        partLower.includes('bruise') || partLower.includes('soreness')) {
      return 'minor';
    }
    
    return 'moderate'; // Default
  }

  private estimateReturnDate(injuryDate: Date, severity: InjuryReport['severity'], bodyPart: string): Date {
    const now = new Date();
    let daysToAdd = 7; // Default 1 week
    
    switch (severity) {
      case 'minor':
        daysToAdd = 3;
        break;
      case 'moderate':
        daysToAdd = 14;
        break;
      case 'major':
        daysToAdd = 60;
        break;
    }
    
    // Adjust based on body part
    const partLower = bodyPart.toLowerCase();
    if (partLower.includes('concussion')) {
      daysToAdd = Math.max(daysToAdd, 14);
    }
    if (partLower.includes('knee') || partLower.includes('shoulder')) {
      daysToAdd *= 1.5;
    }
    
    const returnDate = new Date(now);
    returnDate.setDate(returnDate.getDate() + daysToAdd);
    return returnDate;
  }

  private getFallbackInjuries(sport: 'MLB' | 'NFL' | 'NBA', team: string): InjuryReport[] {
    // Return empty array as fallback - in production, you might have a backup data source
    console.log(`Using fallback injury data for ${sport} ${team}`);
    return [];
  }

  // Utility methods for injury impact analysis
  calculateInjuryImpact(injuries: InjuryReport[], position?: string): number {
    let impact = 0;
    
    for (const injury of injuries) {
      if (position && injury.position !== position) continue;
      
      switch (injury.status) {
        case 'out':
          impact += injury.severity === 'major' ? 0.8 : 0.6;
          break;
        case 'doubtful':
          impact += 0.4;
          break;
        case 'questionable':
          impact += 0.2;
          break;
        case 'probable':
          impact += 0.1;
          break;
      }
    }
    
    return Math.min(1.0, impact); // Cap at 1.0
  }

  getKeyInjuries(injuries: InjuryReport[], sport: 'MLB' | 'NFL' | 'NBA'): InjuryReport[] {
    const keyPositions = this.getKeyPositions(sport);
    
    return injuries.filter(injury => 
      keyPositions.includes(injury.position) && 
      ['out', 'doubtful', 'questionable'].includes(injury.status)
    );
  }

  private getKeyPositions(sport: 'MLB' | 'NFL' | 'NBA'): string[] {
    switch (sport) {
      case 'MLB':
        return ['P', 'C', '1B', '2B', '3B', 'SS', 'OF'];
      case 'NFL':
        return ['QB', 'RB', 'WR', 'TE', 'K'];
      case 'NBA':
        return ['PG', 'SG', 'SF', 'PF', 'C'];
      default:
        return [];
    }
  }

  // Team injury summary
  async getTeamInjurySummary(sport: 'MLB' | 'NFL' | 'NBA', team: string): Promise<{
    totalInjuries: number;
    keyInjuries: number;
    impactScore: number;
    mostSevere: InjuryReport | null;
  }> {
    const injuries = await this.getTeamInjuries(sport, team);
    const keyInjuries = this.getKeyInjuries(injuries, sport);
    const impactScore = this.calculateInjuryImpact(injuries);
    
    const mostSevere = injuries
      .filter(i => i.status === 'out')
      .sort((a, b) => {
        const severityOrder = { major: 3, moderate: 2, minor: 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      })[0] || null;

    return {
      totalInjuries: injuries.length,
      keyInjuries: keyInjuries.length,
      impactScore,
      mostSevere,
    };
  }
}

export const injuryReportAdapter = new InjuryReportAdapter();

