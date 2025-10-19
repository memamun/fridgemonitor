import { NextRequest, NextResponse } from 'next/server';

/**
 * Debug endpoint to check email configuration
 * GET /api/debug-email
 */
export async function GET(request: NextRequest) {
  try {
    const config = {
      resendApiKey: process.env.RESEND_API_KEY ? 'Set (hidden)' : 'Not set',
      enableEmailNotifications: process.env.ENABLE_EMAIL_NOTIFICATIONS,
      notificationFromEmail: process.env.NOTIFICATION_FROM_EMAIL,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
      nodeEnv: process.env.NODE_ENV,
    };

    return NextResponse.json({
      success: true,
      message: 'Email configuration debug info',
      config,
      recommendations: [
        'Set ENABLE_EMAIL_NOTIFICATIONS=true in your environment',
        'Ensure RESEND_API_KEY is properly configured',
        'Verify your Resend domain is verified',
        'Check that NOTIFICATION_FROM_EMAIL uses a verified domain',
      ],
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to get debug info', details: error.message },
      { status: 500 }
    );
  }
}
