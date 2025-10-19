import { NextRequest, NextResponse } from 'next/server';
import { processPendingEmails } from '@/lib/notifications/email';
import { processPendingSMS } from '@/lib/notifications/sms';

/**
 * API endpoint to process notification queue
 * GET /api/notifications/process-queue
 * 
 * This is called by a cron job configured in vercel.json
 * Runs every 5 minutes to process pending notifications
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret for security
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Processing notification queue...');

    // Process emails and SMS in parallel
    await Promise.all([processPendingEmails(50), processPendingSMS(50)]);

    return NextResponse.json({
      success: true,
      message: 'Notification queue processed successfully',
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error processing notification queue:', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to process notification queue',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

