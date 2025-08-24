import { Sport } from '@prisma/client';

export interface EdgeComponents {
  roleUsage?: number;
  opponentWeakness?: number;
  environment?: number;
  recentForm?: number;
  pitchMatchEdge?: number;
  slotVulnerability?: number;
  minutesUsage?: number;
}

export interface EdgeCalculationInput {
  sport: Sport;
  playerId: string;
  gameId: string;
  playerStats: any;
  opponentStats: any;
  gameEnvironment: any;
  recentPerformance: any[];
}

export interface EdgeResult {
  edgeScore: number;
  components: EdgeComponents;
  bestProp: string;
  confidence: number;
  note: string;
}

class EdgeCalculator {
  private weights: Record<Sport, Record<string, number>> = {
    MLB: {
      pitchMatchEdge: 0.35,
      recentForm: 0.25,
      slotVulnerability: 0.25,
      environment: 0.15,
    },
    NFL: {
      roleUsage: 0.30,
      opponentWeakness: 0.30,
      environment: 0.20,
      recentForm: 0.20,
    },
    NBA: {
      minutesUsage: 0.25,
      roleUsage: 0.25,
      opponentWeakness: 0.25,
      environment: 0.15,
      recentForm: 0.10,
    },
  };

  calculateEdge(input: EdgeCalculationInput): EdgeResult {
    switch (input.sport) {
      case 'MLB':
        return this.calculateMLBEdge(input);
      case 'NFL':
        return this.calculateNFLEdge(input);
      case 'NBA':
        return this.calculateNBAEdge(input);
      default:
        throw new Error(`Unsupported sport: ${input.sport}`);
    }
  }

  private calculateMLBEdge(input: EdgeCalculationInput): EdgeResult {
    const components: EdgeComponents = {};
    
    // Pitch Match Edge: Σ(pitch_usage% × hitter_perf_vs_pitchType [xSLG/wOBA])
    components.pitchMatchEdge = this.calculatePitchMatchEdge(
      input.playerStats,
      input.opponentStats
    );

    // Recent Form: z(OPS L7/L30) + event stats (HR/RBI/SB)
    components.recentForm = this.calculateMLBRecentForm(input.recentPerformance);

    // Slot Vulnerability: damage allowed by lineup slot (#1–#9)
    components.slotVulnerability = this.calculateSlotVulnerability(
      input.playerStats.battingOrder,
      input.opponentStats.slotAllowed
    );

    // Environment: ParkBoost + WeatherBoost (wind out, temp, humidity)
    components.environment = this.calculateMLBEnvironment(input.gameEnvironment);

    const edgeScore = this.calculateWeightedScore(components, this.weights.MLB);
    
    return {
      edgeScore,
      components,
      bestProp: this.determineMLBBestProp(components, input.playerStats),
      confidence: this.calculateConfidence(components),
      note: this.generateMLBNote(components, input.playerStats),
    };
  }

  private calculateNFLEdge(input: EdgeCalculationInput): EdgeResult {
    const components: EdgeComponents = {};

    // Role/Usage: snaps%, routes run, targets/target share, carries, RZ share
    components.roleUsage = this.calculateNFLRoleUsage(input.playerStats);

    // Opponent Tendencies: defense vs position, coverage shells, success rates
    components.opponentWeakness = this.calculateNFLOpponentWeakness(
      input.playerStats.position,
      input.opponentStats
    );

    // Game Environment: pace, implied total, spread, stadium/weather
    components.environment = this.calculateNFLEnvironment(input.gameEnvironment);

    // Recent Form: rolling 3/5-game production, route depth, YPRR
    components.recentForm = this.calculateNFLRecentForm(input.recentPerformance);

    const edgeScore = this.calculateWeightedScore(components, this.weights.NFL);

    return {
      edgeScore,
      components,
      bestProp: this.determineNFLBestProp(components, input.playerStats),
      confidence: this.calculateConfidence(components),
      note: this.generateNFLNote(components, input.playerStats),
    };
  }

  private calculateNBAEdge(input: EdgeCalculationInput): EdgeResult {
    const components: EdgeComponents = {};

    // Minutes/Usage: projected minutes, usage%, touch time, on/off splits
    components.minutesUsage = this.calculateNBAMinutesUsage(input.playerStats);

    // Role/Usage: potential assists/rebounds, foul risk
    components.roleUsage = this.calculateNBARoleUsage(input.playerStats);

    // Opponent Tendencies: defensive rating, pace, position matchups
    components.opponentWeakness = this.calculateNBAOpponentWeakness(
      input.playerStats.position,
      input.opponentStats
    );

    // Game Environment: pace, implied totals, back-to-back, altitude
    components.environment = this.calculateNBAEnvironment(input.gameEnvironment);

    // Recent Form: last 5/10 games trend for volume and efficiency
    components.recentForm = this.calculateNBARecentForm(input.recentPerformance);

    const edgeScore = this.calculateWeightedScore(components, this.weights.NBA);

    return {
      edgeScore,
      components,
      bestProp: this.determineNBABestProp(components, input.playerStats),
      confidence: this.calculateConfidence(components),
      note: this.generateNBANote(components, input.playerStats),
    };
  }

  // MLB Specific Calculations
  private calculatePitchMatchEdge(hitterStats: any, pitcherStats: any): number {
    if (!hitterStats.pitchTypePerformance || !pitcherStats.pitchUsage) {
      return 0;
    }

    let totalEdge = 0;
    for (const [pitchType, usage] of Object.entries(pitcherStats.pitchUsage)) {
      const hitterPerf = hitterStats.pitchTypePerformance[pitchType] || 0;
      totalEdge += (usage as number) * hitterPerf;
    }

    return this.normalizeScore(totalEdge);
  }

  private calculateMLBRecentForm(recentGames: any[]): number {
    if (!recentGames || recentGames.length === 0) return 0;

    const last7 = recentGames.slice(0, 7);
    const last30 = recentGames.slice(0, 30);

    const ops7 = this.calculateOPS(last7);
    const ops30 = this.calculateOPS(last30);

    return this.normalizeScore((ops7 + ops30) / 2);
  }

  private calculateSlotVulnerability(battingOrder: number, slotAllowed: any): number {
    if (!slotAllowed || !battingOrder) return 0;
    return this.normalizeScore(slotAllowed[battingOrder] || 0);
  }

  private calculateMLBEnvironment(environment: any): number {
    let envScore = 0;

    // Park factors
    if (environment.parkFactor) {
      envScore += environment.parkFactor * 0.6;
    }

    // Weather boost (wind out, temperature, humidity)
    if (environment.weather) {
      const { windSpeed, windDirection, temperature, humidity } = environment.weather;
      
      // Wind out boost
      if (windDirection === 'out' && windSpeed > 10) {
        envScore += windSpeed * 0.1;
      }

      // Temperature boost (warmer = more offense)
      if (temperature > 75) {
        envScore += (temperature - 75) * 0.02;
      }

      // Humidity factor
      if (humidity < 50) {
        envScore += (50 - humidity) * 0.01;
      }
    }

    return this.normalizeScore(envScore);
  }

  // NFL Specific Calculations
  private calculateNFLRoleUsage(playerStats: any): number {
    let roleScore = 0;

    if (playerStats.snapsPercentage) {
      roleScore += playerStats.snapsPercentage * 0.3;
    }

    if (playerStats.targetShare) {
      roleScore += playerStats.targetShare * 0.4;
    }

    if (playerStats.redZoneShare) {
      roleScore += playerStats.redZoneShare * 0.3;
    }

    return this.normalizeScore(roleScore);
  }

  private calculateNFLOpponentWeakness(position: string, opponentStats: any): number {
    if (!opponentStats.positionAllowed) return 0;

    const positionWeakness = opponentStats.positionAllowed[position] || 0;
    return this.normalizeScore(positionWeakness);
  }

  private calculateNFLEnvironment(environment: any): number {
    let envScore = 0;

    if (environment.pace) {
      envScore += environment.pace * 0.4;
    }

    if (environment.impliedTotal) {
      envScore += environment.impliedTotal * 0.3;
    }

    if (environment.weather && environment.weather.isDome === false) {
      const { windSpeed, precipitation } = environment.weather;
      if (windSpeed > 15) envScore -= 0.2;
      if (precipitation) envScore -= 0.3;
    }

    return this.normalizeScore(envScore);
  }

  private calculateNFLRecentForm(recentGames: any[]): number {
    if (!recentGames || recentGames.length === 0) return 0;

    const last3 = recentGames.slice(0, 3);
    const last5 = recentGames.slice(0, 5);

    const avg3 = this.calculateAverage(last3, 'fantasyPoints');
    const avg5 = this.calculateAverage(last5, 'fantasyPoints');

    return this.normalizeScore((avg3 + avg5) / 2);
  }

  // NBA Specific Calculations
  private calculateNBAMinutesUsage(playerStats: any): number {
    let minutesScore = 0;

    if (playerStats.projectedMinutes) {
      minutesScore += playerStats.projectedMinutes * 0.5;
    }

    if (playerStats.usageRate) {
      minutesScore += playerStats.usageRate * 0.5;
    }

    return this.normalizeScore(minutesScore);
  }

  private calculateNBARoleUsage(playerStats: any): number {
    let roleScore = 0;

    if (playerStats.reboundChances) {
      roleScore += playerStats.reboundChances * 0.3;
    }

    if (playerStats.assistOpportunities) {
      roleScore += playerStats.assistOpportunities * 0.3;
    }

    if (playerStats.touchTime) {
      roleScore += playerStats.touchTime * 0.4;
    }

    return this.normalizeScore(roleScore);
  }

  private calculateNBAOpponentWeakness(position: string, opponentStats: any): number {
    if (!opponentStats.positionDefense) return 0;

    const positionWeakness = opponentStats.positionDefense[position] || 0;
    return this.normalizeScore(positionWeakness);
  }

  private calculateNBAEnvironment(environment: any): number {
    let envScore = 0;

    if (environment.pace) {
      envScore += environment.pace * 0.4;
    }

    if (environment.impliedTotal) {
      envScore += environment.impliedTotal * 0.3;
    }

    if (environment.backToBack) {
      envScore -= 0.2;
    }

    if (environment.altitude && environment.altitude > 5000) {
      envScore += 0.1; // Denver altitude boost
    }

    return this.normalizeScore(envScore);
  }

  private calculateNBARecentForm(recentGames: any[]): number {
    if (!recentGames || recentGames.length === 0) return 0;

    const last5 = recentGames.slice(0, 5);
    const last10 = recentGames.slice(0, 10);

    const avg5 = this.calculateAverage(last5, 'fantasyPoints');
    const avg10 = this.calculateAverage(last10, 'fantasyPoints');

    return this.normalizeScore((avg5 + avg10) / 2);
  }

  // Utility Methods
  private calculateWeightedScore(components: EdgeComponents, weights: Record<string, number>): number {
    let totalScore = 0;
    let totalWeight = 0;

    for (const [component, value] of Object.entries(components)) {
      if (value !== undefined && weights[component]) {
        totalScore += value * weights[component];
        totalWeight += weights[component];
      }
    }

    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  private normalizeScore(value: number): number {
    // Convert to z-score and normalize to 0-1 range
    return Math.max(0, Math.min(1, (value + 3) / 6));
  }

  private calculateConfidence(components: EdgeComponents): number {
    const componentCount = Object.values(components).filter(v => v !== undefined).length;
    const maxComponents = 5;
    return componentCount / maxComponents;
  }

  private calculateOPS(games: any[]): number {
    if (!games || games.length === 0) return 0;
    
    let totalOPS = 0;
    for (const game of games) {
      totalOPS += (game.onBasePercentage || 0) + (game.sluggingPercentage || 0);
    }
    
    return totalOPS / games.length;
  }

  private calculateAverage(games: any[], field: string): number {
    if (!games || games.length === 0) return 0;
    
    let total = 0;
    for (const game of games) {
      total += game[field] || 0;
    }
    
    return total / games.length;
  }

  // Best Prop Determination
  private determineMLBBestProp(components: EdgeComponents, playerStats: any): string {
    if (components.pitchMatchEdge && components.pitchMatchEdge > 0.7) {
      return playerStats.position === 'P' ? 'Strikeouts' : 'Total Bases';
    }
    if (components.environment && components.environment > 0.6) {
      return 'Home Runs';
    }
    return 'Hits + Runs + RBIs';
  }

  private determineNFLBestProp(components: EdgeComponents, playerStats: any): string {
    const position = playerStats.position;
    
    if (position === 'RB') {
      return components.opponentWeakness && components.opponentWeakness > 0.6 
        ? 'Rushing Yards' : 'Rush Attempts';
    }
    if (['WR', 'TE'].includes(position)) {
      return components.roleUsage && components.roleUsage > 0.7 
        ? 'Receiving Yards' : 'Receptions';
    }
    if (position === 'QB') {
      return 'Passing Yards';
    }
    
    return 'Fantasy Points';
  }

  private determineNBABestProp(components: EdgeComponents, playerStats: any): string {
    if (components.minutesUsage && components.minutesUsage > 0.8) {
      return 'Points';
    }
    if (components.roleUsage && components.roleUsage > 0.7) {
      const position = playerStats.position;
      if (['C', 'PF'].includes(position)) return 'Rebounds';
      if (['PG', 'SG'].includes(position)) return 'Assists';
    }
    return 'Points + Rebounds + Assists';
  }

  // Note Generation
  private generateMLBNote(components: EdgeComponents, playerStats: any): string {
    const notes = [];
    
    if (components.pitchMatchEdge && components.pitchMatchEdge > 0.6) {
      notes.push('Strong pitch matchup advantage');
    }
    if (components.environment && components.environment > 0.6) {
      notes.push('Favorable weather/park conditions');
    }
    if (components.recentForm && components.recentForm > 0.7) {
      notes.push('Hot recent form');
    }
    
    return notes.join(', ') || 'Standard matchup';
  }

  private generateNFLNote(components: EdgeComponents, playerStats: any): string {
    const notes = [];
    
    if (components.opponentWeakness && components.opponentWeakness > 0.7) {
      notes.push('Weak opponent defense');
    }
    if (components.roleUsage && components.roleUsage > 0.8) {
      notes.push('High usage expected');
    }
    if (components.environment && components.environment > 0.6) {
      notes.push('Game script favorable');
    }
    
    return notes.join(', ') || 'Standard projection';
  }

  private generateNBANote(components: EdgeComponents, playerStats: any): string {
    const notes = [];
    
    if (components.minutesUsage && components.minutesUsage > 0.8) {
      notes.push('High minutes projection');
    }
    if (components.opponentWeakness && components.opponentWeakness > 0.7) {
      notes.push('Favorable matchup');
    }
    if (components.environment && components.environment > 0.6) {
      notes.push('Fast pace game');
    }
    
    return notes.join(', ') || 'Standard outlook';
  }
}

export const edgeCalculator = new EdgeCalculator();

