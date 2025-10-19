import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/notifications/email';
import { sendSMS } from '@/lib/notifications/sms';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * API endpoint to send notifications
 * POST /api/notifications/send
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();

    // Check authentication
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { type, recipient, subject, message, userId } = body;

    // Validate input
    if (!type || !recipient || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get user preferences
    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId || session.user.id)
      .single();

    let result;

    if (type === 'email') {
      if (!prefs?.email_enabled) {
        return NextResponse.json({ error: 'Email notifications are disabled' }, { status: 400 });
      }

      result = await sendEmail({
        to: recipient,
        subject: subject || 'Notification',
        html: message,
      });
    } else if (type === 'sms') {
      if (!prefs?.sms_enabled) {
        return NextResponse.json({ error: 'SMS notifications are disabled' }, { status: 400 });
      }

      result = await sendSMS({
        to: recipient,
        body: message,
      });
    } else {
      return NextResponse.json({ error: 'Invalid notification type' }, { status: 400 });
    }

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
    });
  } catch (error: any) {
    console.error('Error sending notification:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}


