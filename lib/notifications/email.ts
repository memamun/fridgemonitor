import { Resend } from 'resend';
import { generateAlertEmailTemplate, AlertEmailData } from './templates/alert-email';

// Initialize Resend client
const resend = new Resend(process.env.RESEND_API_KEY);

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send an email using Resend
 */
export async function sendEmail(options: EmailOptions): Promise<SendEmailResult> {
  try {
    // Check if email notifications are enabled
    if (process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'true') {
      console.log('Email notifications are disabled. Skipping email send.');
      return {
        success: true,
        messageId: 'disabled',
      };
    }

    // Validate Resend API key
    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is not configured');
    }

    const from = options.from || process.env.NOTIFICATION_FROM_EMAIL || 'alerts@fridgemonitor.com';

    const { data, error } = await resend.emails.send({
      from,
      to: Array.isArray(options.to) ? options.to : [options.to],
      subject: options.subject,
      html: options.html,
    });

    if (error) {
      console.error('Error sending email:', error);
      return {
        success: false,
        error: error.message || 'Failed to send email',
      };
    }

    console.log('Email sent successfully:', data?.id);
    return {
      success: true,
      messageId: data?.id,
    };
  } catch (error: any) {
    console.error('Exception sending email:', error);
    return {
      success: false,
      error: error.message || 'Failed to send email',
    };
  }
}

/**
 * Send bulk emails (batch send)
 */
export async function sendBulkEmails(emails: EmailOptions[]): Promise<SendEmailResult[]> {
  const results: SendEmailResult[] = [];

  // Send emails in parallel with concurrency limit
  const batchSize = 10;
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map((email) => sendEmail(email)));
    results.push(...batchResults);
  }

  return results;
}

/**
 * Queue an email for later sending
 * This adds the email to the notification_queue table
 */
export async function queueEmail(
  userId: string,
  recipient: string,
  subject: string,
  body: string,
  metadata?: any
): Promise<boolean> {
  try {
    const { createServerSupabaseClient } = await import('@/lib/supabase/server');
    const supabase = createServerSupabaseClient();

    const { error } = await supabase.from('notification_queue').insert({
      user_id: userId,
      type: 'email',
      subject,
      body,
      recipient,
      status: 'pending',
      metadata: metadata || {},
    });

    if (error) {
      console.error('Error queuing email:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Exception queuing email:', error);
    return false;
  }
}

/**
 * Process pending emails from the queue
 */
export async function processPendingEmails(limit: number = 50): Promise<void> {
  try {
    const { createServerSupabaseClient } = await import('@/lib/supabase/server');
    const supabase = createServerSupabaseClient();

    // Get pending emails
    const { data: pendingEmails, error } = await supabase
      .from('notification_queue')
      .select('*')
      .eq('type', 'email')
      .eq('status', 'pending')
      .lt('attempts', 3) // Max 3 attempts
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error || !pendingEmails || pendingEmails.length === 0) {
      return;
    }

    console.log(`Processing ${pendingEmails.length} pending emails...`);

    // Process each email
    for (const email of pendingEmails) {
      const result = await sendEmail({
        to: email.recipient,
        subject: email.subject || 'Notification',
        html: email.body,
      });

      // Update queue status
      await supabase
        .from('notification_queue')
        .update({
          status: result.success ? 'sent' : 'failed',
          attempts: email.attempts + 1,
          sent_at: result.success ? new Date().toISOString() : null,
          error_message: result.error || null,
        })
        .eq('id', email.id);
    }

    console.log('Email processing complete');
  } catch (error) {
    console.error('Exception processing pending emails:', error);
  }
}

/**
 * Send alert email with beautiful template
 */
export async function sendAlertEmail(
  alertData: AlertEmailData,
  recipients: string[]
): Promise<SendEmailResult[]> {
  try {
    // Generate the beautiful HTML email template
    const htmlContent = generateAlertEmailTemplate(alertData);
    
    // Create email options for each recipient
    const emailOptions: EmailOptions[] = recipients.map(recipient => ({
      to: recipient,
      subject: `🚨 Temperature Alert: ${alertData.fridgeName} - ${alertData.severity}`,
      html: htmlContent,
    }));

    // Send emails in parallel
    const results = await sendBulkEmails(emailOptions);
    
    console.log(`Alert email sent to ${recipients.length} recipients`);
    return results;
  } catch (error: any) {
    console.error('Exception sending alert email:', error);
    return [{
      success: false,
      error: error.message || 'Failed to send alert email',
    }];
  }
}


