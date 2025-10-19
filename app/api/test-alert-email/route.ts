import { NextRequest, NextResponse } from 'next/server';
import { sendAlertEmail } from '@/lib/notifications/email';
import { formatDateTime } from '@/lib/utils/format';
import { rateLimiters, getUserIdentifier } from '@/lib/rate-limit';

/**
 * Test endpoint to check email configuration
 * GET /api/test-alert-email
 */
export async function GET(request: NextRequest) {
  try {
    const envCheck = {
      resendApiKey: !!process.env.RESEND_API_KEY,
      enableEmailNotifications: process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true',
      notificationFromEmail: process.env.NOTIFICATION_FROM_EMAIL,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
    };

    return NextResponse.json({
      success: true,
      message: 'Email configuration check',
      environment: envCheck,
      recommendations: [
        'Set ENABLE_EMAIL_NOTIFICATIONS=true in your .env.local file',
        'Ensure RESEND_API_KEY is properly configured',
        'Verify your Resend domain is verified at https://resend.com/domains',
        'Use a verified domain for NOTIFICATION_FROM_EMAIL',
      ],
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to check email configuration', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * Test endpoint to send a sample alert email
 * POST /api/test-alert-email
 */
export async function POST(request: NextRequest) {
  try {
    // Apply strict rate limiting for email testing
    const userIdentifier = getUserIdentifier(request);
    const rateLimitResult = await rateLimiters.email(userIdentifier);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { 
          error: rateLimitResult.message,
          limit: rateLimitResult.limit,
          remaining: rateLimitResult.remaining,
          resetTime: new Date(rateLimitResult.resetTime).toISOString(),
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
            'Retry-After': Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
          },
        }
      );
    }

    // Check environment variables first
    const envCheck = {
      resendApiKey: !!process.env.RESEND_API_KEY,
      enableEmailNotifications: process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true',
      notificationFromEmail: process.env.NOTIFICATION_FROM_EMAIL,
    };

    console.log('Environment check:', envCheck);

    let body;
    try {
      body = await request.json();
    } catch (jsonError) {
      console.error('JSON parsing error:', jsonError);
      return NextResponse.json(
        { error: 'Invalid JSON in request body', details: jsonError.message },
        { status: 400 }
      );
    }

    const { email, severity = 'High' } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Create sample alert data
    const alertEmailData = {
      severity: severity as 'Critical' | 'High' | 'Medium' | 'Low',
      alertTitle: 'Test Temperature Alert: Display Fridge #1',
      alertMessage: 'Temperature reading is outside acceptable range. Immediate attention required.',
      fridgeName: 'Display Fridge #1',
      fridgeLocation: 'Front of Store',
      currentTemperature: 8.5,
      minTemperature: 2,
      maxTemperature: 6,
      alertTime: formatDateTime(new Date()),
      branchName: 'Main Branch',
      dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
      supportUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/support`,
    };

    // Send the test email
    const results = await sendAlertEmail(alertEmailData, [email]);

    const successCount = results.filter(r => r.success).length;
    const failedCount = results.filter(r => !r.success).length;

    return NextResponse.json({
      success: true,
      message: `Test alert email sent to ${email}`,
      environment: envCheck,
      results: {
        total: results.length,
        successful: successCount,
        failed: failedCount,
        details: results,
      },
    });
  } catch (error: any) {
    console.error('Error sending test alert email:', error);
    return NextResponse.json(
      { error: 'Failed to send test email', details: error.message },
      { status: 500 }
    );
  }
}
