import { NextRequest, NextResponse } from 'next/server';
import { getAllowedEmailRecipients, isEmailAllowed, filterAllowedEmails } from '@/lib/notifications/email-config';

/**
 * Test endpoint to verify email recipient configuration
 * GET /api/test-email-recipients
 */
export async function GET(request: NextRequest) {
  try {
    const allowedRecipients = getAllowedEmailRecipients();
    
    // Test email filtering
    const testEmails = [
      'a.a.mamun595@gmail.com',
      'admin@spar.com',
      'admin@fridge.com',
      'manager@example.com',
      'test@test.com'
    ];
    
    const filteredEmails = filterAllowedEmails(testEmails);
    
    return NextResponse.json({
      success: true,
      message: 'Email recipient configuration test',
      configuration: {
        allowedRecipients,
        totalAllowed: allowedRecipients.length,
      },
      testResults: {
        testEmails,
        filteredEmails,
        allowedCount: filteredEmails.length,
        blockedCount: testEmails.length - filteredEmails.length,
      },
      individualTests: testEmails.map(email => ({
        email,
        isAllowed: isEmailAllowed(email),
      })),
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to test email recipients', details: error.message },
      { status: 500 }
    );
  }
}
