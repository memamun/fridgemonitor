/**
 * High-level notification sending functions
 * Handles checking user preferences and sending notifications
 */

import { sendEmail, queueEmail } from './email';
import { temperatureAlertEmail, missedReadingEmail, dailySummaryEmail } from './templates';
import { formatTemperature } from '@/lib/utils/format';
import { format } from 'date-fns';

// SMS fallback functions (when Twilio is not available)
const formatTemperatureAlertSMS = (fridgeName: string, location: string, temperature: number, minTemp: number, maxTemp: number, recordedAt: Date) => {
  return `🚨 Temperature Alert: ${fridgeName} (${location}) is ${temperature}°C (range: ${minTemp}-${maxTemp}°C) at ${format(recordedAt, 'PPpp')}`;
};

const formatMissedReadingSMS = (fridgeName: string, location: string) => {
  return `⚠️ Missed Reading: ${fridgeName} (${location}) is overdue for temperature reading`;
};

const queueSMS = async (userId: string, phoneNumber: string, message: string, metadata?: any) => {
  console.log('SMS queued (Twilio not available):', { userId, phoneNumber, message, metadata });
  return true;
};

export interface NotificationPreferences {
  email_enabled: boolean;
  sms_enabled: boolean;
  phone_number: string | null;
  alert_threshold: boolean;
  alert_missed: boolean;
  alert_summary: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
}

/**
 * Check if current time is within quiet hours
 */
function isQuietHours(prefs: NotificationPreferences): boolean {
  if (!prefs.quiet_hours_start || !prefs.quiet_hours_end) {
    return false;
  }

  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();

  const [startHour, startMin] = prefs.quiet_hours_start.split(':').map(Number);
  const [endHour, endMin] = prefs.quiet_hours_end.split(':').map(Number);

  const startTime = startHour * 60 + startMin;
  const endTime = endHour * 60 + endMin;

  if (startTime <= endTime) {
    return currentTime >= startTime && currentTime <= endTime;
  } else {
    // Quiet hours span midnight
    return currentTime >= startTime || currentTime <= endTime;
  }
}

/**
 * Get user notification preferences
 */
async function getUserPreferences(userId: string): Promise<NotificationPreferences | null> {
  try {
    const { createServerSupabaseClient } = await import('@/lib/supabase/server');
    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // Return default preferences
      return {
        email_enabled: true,
        sms_enabled: false,
        phone_number: null,
        alert_threshold: true,
        alert_missed: true,
        alert_summary: false,
        quiet_hours_start: null,
        quiet_hours_end: null,
      };
    }

    return data as NotificationPreferences;
  } catch (error) {
    console.error('Error getting user preferences:', error);
    return null;
  }
}

/**
 * Send temperature threshold alert notification
 */
export async function sendTemperatureAlert(data: {
  userId: string;
  userEmail: string;
  fridgeName: string;
  location: string;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  recordedAt: Date;
  alertId: string;
}): Promise<boolean> {
  try {
    const prefs = await getUserPreferences(data.userId);
    if (!prefs || !prefs.alert_threshold) {
      return false;
    }

    // Check quiet hours for non-critical alerts
    if (isQuietHours(prefs)) {
      console.log('Skipping notification during quiet hours');
      return false;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const alertLink = `${appUrl}/alerts`;

    // Send email
    if (prefs.email_enabled) {
      const emailHtml = temperatureAlertEmail({
        fridgeName: data.fridgeName,
        location: data.location,
        temperature: data.temperature,
        minTemp: data.minTemp,
        maxTemp: data.maxTemp,
        recordedAt: format(data.recordedAt, 'PPpp'),
        alertLink,
      });

      await queueEmail(
        data.userId,
        data.userEmail,
        `🚨 Temperature Alert: ${data.fridgeName}`,
        emailHtml,
        { alertId: data.alertId, type: 'temperature_alert' }
      );
    }

    // Send SMS
    if (prefs.sms_enabled && prefs.phone_number) {
      const smsBody = formatTemperatureAlertSMS(
        data.fridgeName,
        data.temperature,
        `${data.minTemp}-${data.maxTemp}°C`
      );

      await queueSMS(data.userId, prefs.phone_number, smsBody, {
        alertId: data.alertId,
        type: 'temperature_alert',
      });
    }

    return true;
  } catch (error) {
    console.error('Error sending temperature alert:', error);
    return false;
  }
}

/**
 * Send missed reading notification
 */
export async function sendMissedReadingAlert(data: {
  userId: string;
  userEmail: string;
  fridgeName: string;
  location: string;
  lastReadingTime: string;
  expectedTime: string;
  fridgeId: string;
}): Promise<boolean> {
  try {
    const prefs = await getUserPreferences(data.userId);
    if (!prefs || !prefs.alert_missed) {
      return false;
    }

    // Check quiet hours
    if (isQuietHours(prefs)) {
      console.log('Skipping notification during quiet hours');
      return false;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const recordingLink = `${appUrl}/temperature-readings`;

    // Send email
    if (prefs.email_enabled) {
      const emailHtml = missedReadingEmail({
        fridgeName: data.fridgeName,
        location: data.location,
        lastReadingTime: data.lastReadingTime,
        expectedTime: data.expectedTime,
        recordingLink,
      });

      await queueEmail(
        data.userId,
        data.userEmail,
        `⚠️ Missed Reading: ${data.fridgeName}`,
        emailHtml,
        { fridgeId: data.fridgeId, type: 'missed_reading' }
      );
    }

    // Send SMS
    if (prefs.sms_enabled && prefs.phone_number) {
      const smsBody = formatMissedReadingSMS(data.fridgeName, data.location);

      await queueSMS(data.userId, prefs.phone_number, smsBody, {
        fridgeId: data.fridgeId,
        type: 'missed_reading',
      });
    }

    return true;
  } catch (error) {
    console.error('Error sending missed reading alert:', error);
    return false;
  }
}

/**
 * Send daily summary notification
 */
export async function sendDailySummary(data: {
  userId: string;
  userEmail: string;
  date: string;
  stats: {
    totalReadings: number;
    normalReadings: number;
    outOfRangeReadings: number;
    missedReadings: number;
    activeAlerts: number;
    complianceRate: number;
  };
}): Promise<boolean> {
  try {
    const prefs = await getUserPreferences(data.userId);
    if (!prefs || !prefs.alert_summary || !prefs.email_enabled) {
      return false;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const dashboardLink = `${appUrl}/dashboard`;

    const emailHtml = dailySummaryEmail({
      date: data.date,
      ...data.stats,
      dashboardLink,
    });

    await queueEmail(
      data.userId,
      data.userEmail,
      `📊 Daily Summary: ${data.date}`,
      emailHtml,
      { type: 'daily_summary', date: data.date }
    );

    return true;
  } catch (error) {
    console.error('Error sending daily summary:', error);
    return false;
  }
}

/**
 * Send notification to multiple users (e.g., all branch managers)
 */
export async function sendBulkNotifications(
  users: Array<{ userId: string; userEmail: string }>,
  notificationFn: (data: any) => Promise<boolean>,
  data: any
): Promise<void> {
  const promises = users.map((user) =>
    notificationFn({
      ...data,
      userId: user.userId,
      userEmail: user.userEmail,
    })
  );

  await Promise.allSettled(promises);
}


