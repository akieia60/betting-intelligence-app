import { NextRequest, NextResponse } from 'next/server';
import { dataRefreshService } from '@/lib/services/data-refresh';
import { Sport, RefreshType } from '@prisma/client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sport, types, force } = body;

    // Validate sport if provided
    if (sport && !Object.values(Sport).includes(sport.toUpperCase())) {
      return NextResponse.json(
        { error: 'Invalid sport. Must be MLB, NFL, or NBA' },
        { status: 400 }
      );
    }

    // Validate refresh types if provided
    if (types && !Array.isArray(types)) {
      return NextResponse.json(
        { error: 'Types must be an array' },
        { status: 400 }
      );
    }

    if (types) {
      for (const type of types) {
        if (!Object.values(RefreshType).includes(type)) {
          return NextResponse.json(
            { error: `Invalid refresh type: ${type}` },
            { status: 400 }
          );
        }
      }
    }

    // Check if refresh is already in progress
    if (dataRefreshService.isCurrentlyRefreshing() && !force) {
      return NextResponse.json(
        { 
          error: 'Refresh already in progress',
          queueLength: dataRefreshService.getQueueLength(),
        },
        { status: 409 }
      );
    }

    // Start refresh
    const result = await dataRefreshService.refreshData({
      sport: sport?.toUpperCase(),
      types: types || [RefreshType.FULL],
      force: force || false,
    });

    return NextResponse.json({
      success: result.success,
      refreshId: result.refreshId,
      duration: result.duration,
      recordsProcessed: result.recordsProcessed,
      errors: result.errors,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Refresh API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sport = searchParams.get('sport');

    // Get refresh status
    const isRefreshing = dataRefreshService.isCurrentlyRefreshing();
    const queueLength = dataRefreshService.getQueueLength();
    const lastRefresh = await dataRefreshService.getLastRefresh(
      sport ? sport.toUpperCase() as Sport : undefined
    );

    return NextResponse.json({
      status: {
        isRefreshing,
        queueLength,
      },
      lastRefresh: lastRefresh ? {
        id: lastRefresh.id,
        sport: lastRefresh.sport,
        type: lastRefresh.type,
        status: lastRefresh.status,
        startedAt: lastRefresh.startedAt,
        endedAt: lastRefresh.endedAt,
        duration: lastRefresh.endedAt && lastRefresh.startedAt 
          ? lastRefresh.endedAt.getTime() - lastRefresh.startedAt.getTime()
          : null,
        error: lastRefresh.error,
        metadata: lastRefresh.metadata,
      } : null,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Refresh status API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

