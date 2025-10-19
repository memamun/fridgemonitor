/**
 * Email notification configuration
 * Centralized configuration for email recipients and settings
 */

/**
 * Allowed email recipients for notifications
 * Only these emails will receive alert notifications
 */
export const ALLOWED_EMAIL_RECIPIENTS = [
  'a.a.mamun595@gmail.com',
] as const;

/**
 * Get the list of allowed email recipients
 */
export function getAllowedEmailRecipients(): string[] {
  return [...ALLOWED_EMAIL_RECIPIENTS];
}

/**
 * Check if an email address is allowed to receive notifications
 */
export function isEmailAllowed(email: string): boolean {
  return ALLOWED_EMAIL_RECIPIENTS.includes(email as any);
}

/**
 * Filter a list of emails to only include allowed recipients
 */
export function filterAllowedEmails(emails: string[]): string[] {
  return emails.filter(email => isEmailAllowed(email));
}

/**
 * Get the primary notification email (first in the list)
 */
export function getPrimaryNotificationEmail(): string {
  return ALLOWED_EMAIL_RECIPIENTS[0];
}

/**
 * Email notification settings
 */
export const EMAIL_CONFIG = {
  // Maximum number of emails per hour
  maxEmailsPerHour: 10,
  
  // Maximum number of emails per day
  maxEmailsPerDay: 50,
  
  // Minimum time between emails for the same alert type (in minutes)
  minTimeBetweenSameAlert: 30,
  
  // Email templates
  templates: {
    temperatureAlert: 'temperature-alert',
    missedReading: 'missed-reading',
    systemAlert: 'system-alert',
  },
  
  // Email subjects
  subjects: {
    temperatureAlert: '🚨 Temperature Alert - Fridge Monitor',
    missedReading: '⚠️ Missed Reading Alert - Fridge Monitor',
    systemAlert: '🔧 System Alert - Fridge Monitor',
  },
} as const;
