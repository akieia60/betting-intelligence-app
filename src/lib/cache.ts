import { Redis } from '@upstash/redis';

// Create Redis instance with fallback
let redis: Redis | null = null;

try {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  
  if (url && token) {
    redis = new Redis({ url, token });
    console.log('Redis cache initialized');
  } else {
    console.log('Redis environment variables not found, using memory fallback');
  }
} catch (error) {
  console.log('Redis initialization failed, using memory fallback:', error);
}

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  fallback?: boolean; // Whether to use fallback data if cache fails
}

class CacheManager {
  private defaultTTL = 3600; // 1 hour
  private fallbackData: Map<string, { data: any; timestamp: number }> = new Map();

  async get<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
    try {
      if (redis) {
        const cached = await redis.get(key);
        if (cached) {
          return cached as T;
        }
      }
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
    }
    
    // Try fallback data
    if (options.fallback !== false) {
      const fallback = this.fallbackData.get(key);
      if (fallback && this.isFallbackValid(fallback.timestamp)) {
        return fallback.data as T;
      }
    }
    
    return null;
  }

  async set(key: string, value: any, options: CacheOptions = {}): Promise<void> {
    const ttl = options.ttl || this.defaultTTL;
    
    try {
      if (redis) {
        await redis.setex(key, ttl, JSON.stringify(value));
      }
      
      // Always store in fallback
      this.fallbackData.set(key, {
        data: value,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
      
      // Store in fallback even if Redis fails
      this.fallbackData.set(key, {
        data: value,
        timestamp: Date.now(),
      });
    }
  }

  async del(key: string): Promise<void> {
    try {
      if (redis) {
        await redis.del(key);
      }
      this.fallbackData.delete(key);
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
    }
  }

  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    const cached = await this.get<T>(key, options);
    if (cached !== null) {
      return cached;
    }

    const data = await fetcher();
    await this.set(key, data, options);
    return data;
  }

  // Sport-specific cache keys
  getGameKey(sport: string, gameId: string): string {
    return `game:${sport}:${gameId}`;
  }

  getPlayerKey(sport: string, playerId: string): string {
    return `player:${sport}:${playerId}`;
  }

  getEdgeKey(sport: string, gameId: string, playerId: string): string {
    return `edge:${sport}:${gameId}:${playerId}`;
  }

  getSlateKey(sport: string, date: string): string {
    return `slate:${sport}:${date}`;
  }

  getWeatherKey(lat: number, lng: number): string {
    return `weather:${lat.toFixed(2)}:${lng.toFixed(2)}`;
  }

  // Batch operations
  async getMultiple<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      if (!redis) {
        return keys.map(() => null);
      }
      const pipeline = redis.pipeline();
      keys.forEach(key => pipeline.get(key));
      const results = await pipeline.exec();
      return results.map(result => result as T | null);
    } catch (error) {
      console.error('Cache getMultiple error:', error);
      return keys.map(() => null);
    }
  }

  async setMultiple(items: Array<{ key: string; value: any; ttl?: number }>): Promise<void> {
    try {
      if (!redis) {
        return;
      }
      const pipeline = redis.pipeline();
      items.forEach(item => {
        const ttl = item.ttl || this.defaultTTL;
        pipeline.setex(item.key, ttl, JSON.stringify(item.value));
      });
      await pipeline.exec();
    } catch (error) {
      console.error('Cache setMultiple error:', error);
    }
  }

  // Cache invalidation patterns
  async invalidatePattern(pattern: string): Promise<void> {
    try {
      // Note: This is a simplified version. In production, you might want to use Redis SCAN
      // For now, we'll track keys and invalidate manually
      console.log(`Invalidating cache pattern: ${pattern}`);
    } catch (error) {
      console.error('Cache invalidation error:', error);
    }
  }

  async invalidateSport(sport: string): Promise<void> {
    await this.invalidatePattern(`*:${sport}:*`);
  }

  async invalidateGame(sport: string, gameId: string): Promise<void> {
    await this.invalidatePattern(`*:${sport}:${gameId}*`);
  }

  // Health check
  async isHealthy(): Promise<boolean> {
    try {
      if (redis) {
        await redis.ping();
        return true;
      } else {
        // Memory cache is always healthy
        return true;
      }
    } catch (error) {
      console.error('Cache health check failed:', error);
      return false;
    }
  }

  // Fallback data management
  private isFallbackValid(timestamp: number): boolean {
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    return Date.now() - timestamp < maxAge;
  }

  clearFallbackData(): void {
    this.fallbackData.clear();
  }

  getFallbackStats(): { keys: number; totalSize: number } {
    let totalSize = 0;
    this.fallbackData.forEach(value => {
      totalSize += JSON.stringify(value.data).length;
    });
    
    return {
      keys: this.fallbackData.size,
      totalSize,
    };
  }
}

export const cache = new CacheManager();

// Cache TTL constants
export const CACHE_TTL = {
  GAME_DATA: 300, // 5 minutes
  PLAYER_STATS: 1800, // 30 minutes
  WEATHER: 900, // 15 minutes
  EDGES: 600, // 10 minutes
  SLATE: 300, // 5 minutes
  ODDS: 180, // 3 minutes
  INJURIES: 3600, // 1 hour
  LONG_TERM: 86400, // 24 hours
} as const;

