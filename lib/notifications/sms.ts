/**
 * SMS notification service using Twilio (Optional)
 */

export interface SMSOptions {
  to: string;
  body: string;
}

export interface SendSMSResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send an SMS using Twilio
 */
export async function sendSMS(options: SMSOptions): Promise<SendSMSResult> {
  try {
    // Check if SMS notifications are enabled
    if (process.env.ENABLE_SMS_NOTIFICATIONS !== 'true') {
      console.log('SMS notifications are disabled. Skipping SMS send.');
      return {
        success: true,
        messageId: 'disabled',
      };
    }

    // Validate Twilio credentials
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
      console.error('Twilio credentials not configured');
      return {
        success: false,
        error: 'Twilio credentials not configured',
      };
    }

    // Import Twilio SDK dynamically (since it's optional)
    let twilio;
    try {
      twilio = require('twilio');
    } catch (e) {
      console.error('Twilio SDK not installed. Install with: pnpm add twilio');
      return {
        success: false,
        error: 'Twilio SDK not installed',
      };
    }
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

    const message = await client.messages.create({
      body: options.body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: options.to,
    });

    console.log('SMS sent successfully:', message.sid);
    return {
      success: true,
      messageId: message.sid,
    };
  } catch (error: any) {
    console.error('Exception sending SMS:', error);
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    };
  }
}

/**
 * Queue an SMS for later sending
 */
export async function queueSMS(
  userId: string,
  recipient: string,
  body: string,
  metadata?: any
): Promise<boolean> {
  try {
    const { createServerSupabaseClient } = await import('@/lib/supabase/server');
    const supabase = createServerSupabaseClient();

    const { error } = await supabase.from('notification_queue').insert({
      user_id: userId,
      type: 'sms',
      body,
      recipient,
      status: 'pending',
      metadata: metadata || {},
    });

    if (error) {
      console.error('Error queuing SMS:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Exception queuing SMS:', error);
    return false;
  }
}

/**
 * Process pending SMS messages from the queue
 */
export async function processPendingSMS(limit: number = 50): Promise<void> {
  try {
    const { createServerSupabaseClient } = await import('@/lib/supabase/server');
    const supabase = createServerSupabaseClient();

    // Get pending SMS messages
    const { data: pendingSMS, error } = await supabase
      .from('notification_queue')
      .select('*')
      .eq('type', 'sms')
      .eq('status', 'pending')
      .lt('attempts', 3) // Max 3 attempts
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error || !pendingSMS || pendingSMS.length === 0) {
      return;
    }

    console.log(`Processing ${pendingSMS.length} pending SMS messages...`);

    // Process each SMS
    for (const sms of pendingSMS) {
      const result = await sendSMS({
        to: sms.recipient,
        body: sms.body,
      });

      // Update queue status
      await supabase
        .from('notification_queue')
        .update({
          status: result.success ? 'sent' : 'failed',
          attempts: sms.attempts + 1,
          sent_at: result.success ? new Date().toISOString() : null,
          error_message: result.error || null,
        })
        .eq('id', sms.id);
    }

    console.log('SMS processing complete');
  } catch (error) {
    console.error('Exception processing pending SMS:', error);
  }
}

/**
 * Format SMS message for temperature alert
 */
export function formatTemperatureAlertSMS(
  fridgeName: string,
  temperature: number,
  range: string
): string {
  return `ALERT: ${fridgeName} temperature ${temperature}°C is outside range ${range}. Check immediately.`;
}

/**
 * Format SMS message for missed reading
 */
export function formatMissedReadingSMS(fridgeName: string, location: string): string {
  return `REMINDER: Temperature reading for ${fridgeName} (${location}) is overdue. Record now.`;
}

