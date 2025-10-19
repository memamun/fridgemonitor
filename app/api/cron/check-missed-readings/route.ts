import { NextRequest, NextResponse } from 'next/server';
import { processMissedReadings } from '@/lib/schedulers/missed-readings';

/**
 * Cron endpoint to check for missed temperature readings
 * GET /api/cron/check-missed-readings
 * 
 * Configured in vercel.json to run every 2 hours
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret for security
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Starting missed readings check...');

    const result = await processMissedReadings();

    return NextResponse.json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error in missed readings cron:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to check missed readings',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Allow manual trigger during development
export async function POST(request: NextRequest) {
  return GET(request);
}

