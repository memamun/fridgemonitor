/**
 * Missed reading detection logic
 * Checks for fridges that haven't had readings within expected time windows
 */

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { sendMissedReadingAlert } from '@/lib/notifications/send';
import { sendAlertEmail } from '@/lib/notifications/email';
import { format, parseISO, differenceInMinutes } from 'date-fns';
import { formatDateTime } from '@/lib/utils/format';
import { getAllowedEmailRecipients } from '@/lib/notifications/email-config';

export interface MissedReading {
  fridgeId: string;
  fridgeName: string;
  location: string;
  lastReadingTime: string;
  expectedTime: string;
  gracePeriodMinutes: number;
  minutesOverdue: number;
}

/**
 * Check for missed readings and return list of fridges that need attention
 */
export async function checkMissedReadings(): Promise<MissedReading[]> {
  try {
    const supabase = createServerSupabaseClient();
    const now = new Date();
    const missedReadings: MissedReading[] = [];

    // Get all active fridges with their reading schedules
    const { data: fridges, error } = await supabase
      .from('fridges')
      .select('id, name, location, reading_frequency, reading_times, grace_period_minutes, last_reading_at, branch_id')
      .eq('status', 'Active');

    if (error || !fridges) {
      console.error('Error fetching fridges:', error);
      return [];
    }

    for (const fridge of fridges) {
      const isOverdue = await isFridgeOverdue(fridge, now);
      
      if (isOverdue) {
        const minutesOverdue = fridge.last_reading_at
          ? differenceInMinutes(now, parseISO(fridge.last_reading_at))
          : 9999;

        const expectedTimes = fridge.reading_times || ['14:00:00'];
        const expectedTime = expectedTimes[0];

        missedReadings.push({
          fridgeId: fridge.id,
          fridgeName: fridge.name,
          location: fridge.location,
          lastReadingTime: fridge.last_reading_at
            ? format(parseISO(fridge.last_reading_at), 'PPpp')
            : 'Never',
          expectedTime: expectedTime,
          gracePeriodMinutes: fridge.grace_period_minutes || 60,
          minutesOverdue,
        });
      }
    }

    return missedReadings;
  } catch (error) {
    console.error('Error checking missed readings:', error);
    return [];
  }
}

/**
 * Check if a specific fridge is overdue for a reading
 */
async function isFridgeOverdue(fridge: any, now: Date): Promise<boolean> {
  const { reading_frequency, reading_times, grace_period_minutes, last_reading_at } = fridge;
  
  const gracePeriod = grace_period_minutes || 60;
  const times = reading_times || ['14:00:00'];

  // If never had a reading and grace period has passed, it's overdue
  if (!last_reading_at) {
    return true;
  }

  const lastReading = parseISO(last_reading_at);
  const minutesSinceLastReading = differenceInMinutes(now, lastReading);

  switch (reading_frequency) {
    case 'hourly':
      // Should have reading every hour
      return minutesSinceLastReading > (60 + gracePeriod);

    case 'twice-daily':
      // Check if we've passed any expected reading time + grace period
      for (const time of times) {
        const [hours, minutes] = time.split(':').map(Number);
        const expectedTime = new Date(now);
        expectedTime.setHours(hours, minutes, 0, 0);

        if (now > expectedTime && lastReading < expectedTime) {
          const minutesOverdue = differenceInMinutes(now, expectedTime);
          if (minutesOverdue > gracePeriod) {
            return true;
          }
        }
      }
      return false;

    case 'daily':
    default:
      // Should have at least one reading per day
      // Check if last reading was before today's expected time
      const [hours, minutes] = times[0].split(':').map(Number);
      const expectedTime = new Date(now);
      expectedTime.setHours(hours, minutes, 0, 0);

      // If we're past the expected time + grace period and last reading was before that
      if (now > expectedTime && lastReading < expectedTime) {
        const minutesOverdue = differenceInMinutes(now, expectedTime);
        return minutesOverdue > gracePeriod;
      }

      return false;
  }
}

/**
 * Create alerts for missed readings
 */
export async function createMissedReadingAlerts(missedReadings: MissedReading[]): Promise<number> {
  if (missedReadings.length === 0) {
    return 0;
  }

  try {
    const supabase = createServerSupabaseClient();
    let alertsCreated = 0;

    for (const missed of missedReadings) {
      // Check if alert already exists for this fridge (to avoid duplicates)
      const { data: existingAlert } = await supabase
        .from('alerts')
        .select('id')
        .eq('fridge_id', missed.fridgeId)
        .eq('alert_type', 'missed_reading')
        .eq('status', 'Active')
        .single();

      if (existingAlert) {
        console.log(`Alert already exists for fridge: ${missed.fridgeName}`);
        continue;
      }

      // Get fridge details including organization and branch
      const { data: fridge } = await supabase
        .from('fridges')
        .select('*, branch:branches(id, name, organization_id)')
        .eq('id', missed.fridgeId)
        .single();

      if (!fridge) continue;

      // Create alert
      const message = `Temperature reading for ${missed.fridgeName} (${missed.location}) is overdue. Last reading: ${missed.lastReadingTime}. Expected by: ${missed.expectedTime}.`;

      const { data: alert, error } = await supabase
        .from('alerts')
        .insert({
          fridge_id: missed.fridgeId,
          alert_type: 'missed_reading',
          severity: 'Medium',
          message,
          status: 'Active',
          organization_id: fridge.branch?.organization_id,
          branch_id: fridge.branch_id,
          metadata: {
            last_reading_time: missed.lastReadingTime,
            expected_time: missed.expectedTime,
            minutes_overdue: missed.minutesOverdue,
          },
        })
        .select()
        .single();

      if (error) {
        console.error(`Error creating alert for fridge ${missed.fridgeName}:`, error);
        continue;
      }

      alertsCreated++;

      // Send notifications to branch managers
      const { data: managers } = await supabase
        .from('user_profiles')
        .select('id, email')
        .eq('branch_id', fridge.branch_id)
        .in('role', ['branch_manager', 'hq_admin']);

      if (managers && managers.length > 0) {
        // Prepare alert email data for missed reading
        const alertEmailData = {
          severity: 'Medium' as const,
          alertTitle: `Missed Reading Alert: ${missed.fridgeName}`,
          alertMessage: message,
          fridgeName: missed.fridgeName,
          fridgeLocation: missed.location,
          currentTemperature: 0, // Not applicable for missed readings
          minTemperature: fridge.min_temp || 0,
          maxTemperature: fridge.max_temp || 0,
          alertTime: formatDateTime(new Date()),
          branchName: fridge.branch?.name || 'Unknown Branch',
          dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
          supportUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/support`,
        };

        // Send beautiful alert emails - only to allowed recipients
        const recipientEmails = getAllowedEmailRecipients();
        console.log('Missed reading email recipients (filtered):', recipientEmails);
        
        sendAlertEmail(alertEmailData, recipientEmails)
          .then((results) => {
            const successCount = results.filter(r => r.success).length;
            console.log(`Missed reading alert emails sent: ${successCount}/${results.length} successful`);
          })
          .catch((error) => console.error('Error sending missed reading alert emails:', error));

        // Also send legacy notifications (for backward compatibility)
        for (const manager of managers) {
          await sendMissedReadingAlert({
            userId: manager.id,
            userEmail: manager.email,
            fridgeName: missed.fridgeName,
            location: missed.location,
            lastReadingTime: missed.lastReadingTime,
            expectedTime: missed.expectedTime,
            fridgeId: missed.fridgeId,
          });
        }
      }
    }

    return alertsCreated;
  } catch (error) {
    console.error('Error creating missed reading alerts:', error);
    return 0;
  }
}

/**
 * Main function to check and alert on missed readings
 * This should be called by a cron job
 */
export async function processMissedReadings(): Promise<{
  success: boolean;
  missedCount: number;
  alertsCreated: number;
  error?: string;
}> {
  try {
    console.log('Checking for missed readings...');

    const missedReadings = await checkMissedReadings();
    console.log(`Found ${missedReadings.length} missed readings`);

    const alertsCreated = await createMissedReadingAlerts(missedReadings);
    console.log(`Created ${alertsCreated} new alerts`);

    return {
      success: true,
      missedCount: missedReadings.length,
      alertsCreated,
    };
  } catch (error: any) {
    console.error('Error processing missed readings:', error);
    return {
      success: false,
      missedCount: 0,
      alertsCreated: 0,
      error: error.message,
    };
  }
}

