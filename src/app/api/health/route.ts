import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cache } from '@/lib/cache';

export async function GET() {
  try {
    const startTime = Date.now();
    
    // Check database connection
    let dbStatus = 'unknown';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch (error) {
      dbStatus = 'disconnected';
      console.error('Database health check failed:', error);
    }

    // Check cache connection
    let cacheStatus = 'unknown';
    try {
      const isHealthy = await cache.isHealthy();
      cacheStatus = isHealthy ? 'connected' : 'disconnected';
    } catch (error) {
      cacheStatus = 'disconnected';
      console.error('Cache health check failed:', error);
    }

    const responseTime = Date.now() - startTime;

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        database: dbStatus,
        cache: cacheStatus,
        api: 'connected',
      },
      responseTime: `${responseTime}ms`,
      version: '1.0.0',
    });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        error: 'Health check failed',
      },
      { status: 500 }
    );
  }
}

