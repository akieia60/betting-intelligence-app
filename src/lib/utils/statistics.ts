export interface StatisticalData {
  values: number[];
  mean?: number;
  standardDeviation?: number;
  median?: number;
  percentiles?: Record<number, number>;
}

export interface ZScoreResult {
  zScore: number;
  percentile: number;
  normalized: number; // 0-1 scale
}

class StatisticsUtils {
  // Basic statistical calculations
  calculateMean(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  calculateMedian(values: number[]): number {
    if (values.length === 0) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  calculateStandardDeviation(values: number[], mean?: number): number {
    if (values.length === 0) return 0;
    
    const avg = mean ?? this.calculateMean(values);
    const squaredDiffs = values.map(value => Math.pow(value - avg, 2));
    const variance = this.calculateMean(squaredDiffs);
    
    return Math.sqrt(variance);
  }

  calculatePercentile(values: number[], percentile: number): number {
    if (values.length === 0) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const index = (percentile / 100) * (sorted.length - 1);
    
    if (Number.isInteger(index)) {
      return sorted[index];
    }
    
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  }

  // Z-score calculations
  calculateZScore(value: number, mean: number, standardDeviation: number): ZScoreResult {
    if (standardDeviation === 0) {
      return {
        zScore: 0,
        percentile: 50,
        normalized: 0.5,
      };
    }

    const zScore = (value - mean) / standardDeviation;
    const percentile = this.zScoreToPercentile(zScore);
    const normalized = this.normalizeZScore(zScore);

    return {
      zScore,
      percentile,
      normalized,
    };
  }

  calculateZScoreFromArray(value: number, values: number[]): ZScoreResult {
    const mean = this.calculateMean(values);
    const standardDeviation = this.calculateStandardDeviation(values, mean);
    
    return this.calculateZScore(value, mean, standardDeviation);
  }

  // Normalize z-score to 0-1 range (useful for edge calculations)
  normalizeZScore(zScore: number, clampRange: number = 3): number {
    // Clamp z-score to reasonable range (default: -3 to +3)
    const clampedZScore = Math.max(-clampRange, Math.min(clampRange, zScore));
    
    // Convert to 0-1 range
    return (clampedZScore + clampRange) / (2 * clampRange);
  }

  // Convert z-score to percentile
  zScoreToPercentile(zScore: number): number {
    // Approximation of cumulative distribution function for standard normal
    const t = 1 / (1 + 0.2316419 * Math.abs(zScore));
    const d = 0.3989423 * Math.exp(-zScore * zScore / 2);
    const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    
    return zScore > 0 ? (1 - prob) * 100 : prob * 100;
  }

  // Batch z-score calculations for slate normalization
  calculateSlateZScores(data: Array<{ id: string; value: number }>): Array<{ id: string; value: number; zScore: ZScoreResult }> {
    const values = data.map(item => item.value);
    const mean = this.calculateMean(values);
    const standardDeviation = this.calculateStandardDeviation(values, mean);

    return data.map(item => ({
      ...item,
      zScore: this.calculateZScore(item.value, mean, standardDeviation),
    }));
  }

  // Rolling statistics for recent form calculations
  calculateRollingAverage(values: number[], window: number): number[] {
    const result: number[] = [];
    
    for (let i = 0; i < values.length; i++) {
      const start = Math.max(0, i - window + 1);
      const windowValues = values.slice(start, i + 1);
      result.push(this.calculateMean(windowValues));
    }
    
    return result;
  }

  calculateRollingStandardDeviation(values: number[], window: number): number[] {
    const result: number[] = [];
    
    for (let i = 0; i < values.length; i++) {
      const start = Math.max(0, i - window + 1);
      const windowValues = values.slice(start, i + 1);
      result.push(this.calculateStandardDeviation(windowValues));
    }
    
    return result;
  }

  // Trend analysis
  calculateTrend(values: number[]): { slope: number; direction: 'up' | 'down' | 'flat'; strength: number } {
    if (values.length < 2) {
      return { slope: 0, direction: 'flat', strength: 0 };
    }

    // Simple linear regression
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;

    const sumX = x.reduce((sum, val) => sum + val, 0);
    const sumY = y.reduce((sum, val) => sum + val, 0);
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
    const sumXX = x.reduce((sum, val) => sum + val * val, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    
    const direction = slope > 0.1 ? 'up' : slope < -0.1 ? 'down' : 'flat';
    const strength = Math.abs(slope);

    return { slope, direction, strength };
  }

  // Correlation analysis
  calculateCorrelation(x: number[], y: number[]): number {
    if (x.length !== y.length || x.length === 0) return 0;

    const n = x.length;
    const sumX = x.reduce((sum, val) => sum + val, 0);
    const sumY = y.reduce((sum, val) => sum + val, 0);
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
    const sumXX = x.reduce((sum, val) => sum + val * val, 0);
    const sumYY = y.reduce((sum, val) => sum + val * val, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  }

  // Outlier detection
  detectOutliers(values: number[], method: 'iqr' | 'zscore' = 'iqr'): { outliers: number[]; indices: number[] } {
    if (method === 'zscore') {
      const mean = this.calculateMean(values);
      const std = this.calculateStandardDeviation(values, mean);
      const outliers: number[] = [];
      const indices: number[] = [];

      values.forEach((value, index) => {
        const zScore = Math.abs((value - mean) / std);
        if (zScore > 2.5) {
          outliers.push(value);
          indices.push(index);
        }
      });

      return { outliers, indices };
    } else {
      // IQR method
      const q1 = this.calculatePercentile(values, 25);
      const q3 = this.calculatePercentile(values, 75);
      const iqr = q3 - q1;
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;

      const outliers: number[] = [];
      const indices: number[] = [];

      values.forEach((value, index) => {
        if (value < lowerBound || value > upperBound) {
          outliers.push(value);
          indices.push(index);
        }
      });

      return { outliers, indices };
    }
  }

  // Confidence intervals
  calculateConfidenceInterval(values: number[], confidence: number = 0.95): { lower: number; upper: number; margin: number } {
    const mean = this.calculateMean(values);
    const std = this.calculateStandardDeviation(values, mean);
    const n = values.length;

    // t-distribution critical value (approximation for large n)
    const alpha = 1 - confidence;
    const tValue = this.getTValue(alpha / 2, n - 1);
    
    const margin = tValue * (std / Math.sqrt(n));
    
    return {
      lower: mean - margin,
      upper: mean + margin,
      margin,
    };
  }

  // Approximate t-value for confidence intervals
  private getTValue(alpha: number, df: number): number {
    // Simplified approximation - in production, use a proper t-table
    if (df >= 30) return 1.96; // Normal approximation
    if (df >= 20) return 2.086;
    if (df >= 10) return 2.228;
    return 2.776; // Conservative estimate for small samples
  }

  // Weighted statistics
  calculateWeightedMean(values: number[], weights: number[]): number {
    if (values.length !== weights.length || values.length === 0) return 0;

    const weightedSum = values.reduce((sum, value, i) => sum + value * weights[i], 0);
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

    return totalWeight === 0 ? 0 : weightedSum / totalWeight;
  }

  calculateWeightedStandardDeviation(values: number[], weights: number[], weightedMean?: number): number {
    if (values.length !== weights.length || values.length === 0) return 0;

    const mean = weightedMean ?? this.calculateWeightedMean(values, weights);
    const weightedSquaredDiffs = values.reduce((sum, value, i) => sum + weights[i] * Math.pow(value - mean, 2), 0);
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

    return totalWeight === 0 ? 0 : Math.sqrt(weightedSquaredDiffs / totalWeight);
  }

  // Performance metrics
  calculateSharpeRatio(returns: number[], riskFreeRate: number = 0): number {
    const excessReturns = returns.map(r => r - riskFreeRate);
    const meanExcessReturn = this.calculateMean(excessReturns);
    const volatility = this.calculateStandardDeviation(excessReturns);

    return volatility === 0 ? 0 : meanExcessReturn / volatility;
  }

  // Data quality checks
  validateData(values: number[]): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];

    if (values.length === 0) {
      issues.push('Empty dataset');
    }

    const hasNaN = values.some(v => isNaN(v));
    if (hasNaN) {
      issues.push('Contains NaN values');
    }

    const hasInfinite = values.some(v => !isFinite(v));
    if (hasInfinite) {
      issues.push('Contains infinite values');
    }

    const variance = this.calculateStandardDeviation(values);
    if (variance === 0 && values.length > 1) {
      issues.push('Zero variance (all values identical)');
    }

    return {
      isValid: issues.length === 0,
      issues,
    };
  }
}

export const statistics = new StatisticsUtils();

