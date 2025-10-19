# Notification System Implementation Guide

This document describes the notification system that has been implemented for the Fridge Monitor application.

## Overview

The notification system provides:
- Email notifications using Resend
- SMS notifications using Twilio (optional)
- User notification preferences
- Notification queue with retry logic
- Missed reading detection
- Automated alerts

## Architecture

### Components

1. **Email Service** (`lib/notifications/email.ts`)
   - Resend integration
   - Email template rendering
   - Queue management
   - Batch processing

2. **SMS Service** (`lib/notifications/sms.ts`)
   - Twilio integration
   - SMS formatting
   - Queue management

3. **Notification Templates** (`lib/notifications/templates.ts`)
   - Temperature alert emails
   - Missed reading emails
   - Daily summary emails
   - User invitation emails

4. **Notification Sender** (`lib/notifications/send.ts`)
   - High-level notification functions
   - User preference checking
   - Quiet hours enforcement
   - Bulk notifications

5. **Missed Reading Scheduler** (`lib/schedulers/missed-readings.ts`)
   - Periodic check for missed readings
   - Alert generation
   - Manager notifications

## Database Schema

### notification_preferences
```sql
- user_id (UUID, FK to auth.users)
- email_enabled (BOOLEAN)
- sms_enabled (BOOLEAN)
- phone_number (VARCHAR)
- alert_threshold (BOOLEAN)
- alert_missed (BOOLEAN)
- alert_summary (BOOLEAN)
- quiet_hours_start (TIME)
- quiet_hours_end (TIME)
```

### notification_queue
```sql
- id (UUID)
- user_id (UUID, FK to auth.users)
- type (VARCHAR: email, sms)
- subject (VARCHAR)
- body (TEXT)
- recipient (VARCHAR)
- status (VARCHAR: pending, sent, failed)
- attempts (INTEGER)
- sent_at (TIMESTAMP)
- error_message (TEXT)
- metadata (JSONB)
```

### user_invitations
```sql
- id (UUID)
- email (VARCHAR)
- role (VARCHAR)
- branch_id (UUID, FK to branches)
- organization_id (UUID, FK to organizations)
- token (VARCHAR, unique)
- invited_by (UUID, FK to auth.users)
- expires_at (TIMESTAMP)
- accepted_at (TIMESTAMP)
- status (VARCHAR: pending, accepted, expired, cancelled)
```

## Setup Instructions

### 1. Database Migration

Run the migration files in order:
```bash
# In Supabase SQL Editor or using migration tools
1. database/migrations/add_notification_tables.sql
2. database/migrations/add_reading_schedule_fields.sql
```

### 2. Environment Variables

Add to `.env.local`:
```env
# Email Service (Resend)
RESEND_API_KEY=re_xxxxx
NOTIFICATION_FROM_EMAIL=alerts@fridgemonitor.com

# SMS Service (Twilio - Optional)
TWILIO_ACCOUNT_SID=ACxxxxx
TWILIO_AUTH_TOKEN=xxxxx
TWILIO_PHONE_NUMBER=+1234567890

# Notification Settings
ENABLE_EMAIL_NOTIFICATIONS=true
ENABLE_SMS_NOTIFICATIONS=false

# Cron Secret
CRON_SECRET=your-secret-key

# App URLs
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### 3. Resend Setup

1. Sign up at [resend.com](https://resend.com)
2. Verify your domain or use a sandbox domain for testing
3. Generate an API key
4. Add API key to environment variables

### 4. Twilio Setup (Optional)

1. Sign up at [twilio.com](https://twilio.com)
2. Get a phone number
3. Get Account SID and Auth Token
4. Add credentials to environment variables

### 5. Vercel Cron Jobs

The `vercel.json` file configures two cron jobs:

1. **Check Missed Readings** - Runs every 2 hours
   - Path: `/api/cron/check-missed-readings`
   - Schedule: `0 */2 * * *`

2. **Process Notification Queue** - Runs every 5 minutes
   - Path: `/api/notifications/process-queue`
   - Schedule: `*/5 * * * *`

For security, all cron endpoints verify the `CRON_SECRET` header.

## API Endpoints

### POST /api/temperature-readings
Records temperature and triggers alerts if out of range.

**Request:**
```json
{
  "fridge_id": "uuid",
  "temperature": 5.5,
  "notes": "Optional notes"
}
```

**Response:**
```json
{
  "success": true,
  "reading": { "id": "uuid", "temperature": 5.5, "recorded_at": "2024-..." },
  "isOutOfRange": false,
  "alertCreated": false,
  "message": "Temperature recorded successfully."
}
```

### POST /api/notifications/send
Send a notification (requires authentication).

**Request:**
```json
{
  "type": "email",
  "recipient": "user@example.com",
  "subject": "Test",
  "message": "<p>HTML content</p>"
}
```

### GET /api/notifications/process-queue
Process pending notifications (cron job).

**Headers:**
```
Authorization: Bearer {CRON_SECRET}
```

### GET /api/cron/check-missed-readings
Check for missed readings (cron job).

**Headers:**
```
Authorization: Bearer {CRON_SECRET}
```

## User Interface

### Settings Pages

1. **Notification Settings** (`/settings/notifications`)
   - Toggle email/SMS notifications
   - Select alert types
   - Set quiet hours
   - Phone number management
   - Test notification button

2. **Profile Settings** (`/settings/profile`)
   - View user information
   - Organization details
   - Branch information

### Admin Pages

1. **User Management** (`/admin/users`)
   - View all users
   - Search and filter
   - Activate/deactivate users
   - Invite new users (coming soon)

## Notification Flow

### Temperature Alert Flow

1. User submits temperature reading via `/api/temperature-readings`
2. API checks if temperature is out of range
3. If out of range:
   - Create alert in database
   - Get branch managers
   - Queue notifications for each manager
4. Cron job processes queue every 5 minutes
5. Notifications are sent via email/SMS based on preferences

### Missed Reading Flow

1. Cron job runs every 2 hours
2. Query fridges with no recent readings
3. Compare last reading time with expected schedule
4. Create missed reading alerts
5. Queue notifications for branch managers
6. Process queue and send notifications

## Testing

### Test Email Notification

1. Navigate to `/settings/notifications`
2. Enable email notifications
3. Click "Send Test Email"
4. Check your inbox

### Test Temperature Alert

1. Navigate to `/temperature-readings`
2. Record a temperature outside the fridge's acceptable range
3. Check that:
   - Alert is created in `/alerts`
   - Notification is queued in database
   - Email is sent (check inbox)

### Test Missed Reading Detection

1. Ensure a fridge has not had a reading today
2. Manually trigger the cron job:
   ```bash
   curl -X POST http://localhost:3000/api/cron/check-missed-readings \
     -H "Authorization: Bearer your-cron-secret"
   ```
3. Check that:
   - Alert is created
   - Notification is sent to managers

## Troubleshooting

### Emails Not Sending

1. Check `RESEND_API_KEY` is set correctly
2. Verify `ENABLE_EMAIL_NOTIFICATIONS=true`
3. Check Resend dashboard for errors
4. Verify domain is verified in Resend

### SMS Not Sending

1. Check Twilio credentials are correct
2. Verify `ENABLE_SMS_NOTIFICATIONS=true`
3. Check Twilio console for errors
4. Ensure phone number is in E.164 format (+1234567890)

### Notifications Not Being Processed

1. Check cron jobs are configured in Vercel
2. Verify `CRON_SECRET` matches between env and cron config
3. Check logs in Vercel dashboard
4. Manually trigger cron endpoints to test

### Quiet Hours Not Working

1. Verify quiet hours are set in user preferences
2. Check time format is correct (HH:MM)
3. Test during and outside quiet hours

## Future Enhancements

1. **Notification History**
   - View past notifications
   - Resend failed notifications
   - Analytics and insights

2. **User Invitations**
   - Complete invitation flow
   - Email-based onboarding
   - Password setup for new users

3. **Advanced Alerting**
   - Custom alert rules
   - Escalation policies
   - Alert suppression

4. **Push Notifications**
   - Browser push notifications
   - Mobile app notifications (future)

5. **Audit Log Viewer**
   - Complete audit log interface
   - Export capabilities
   - Real-time updates

## Security Considerations

1. **Cron Secret**
   - Always use a strong, random secret
   - Never expose in client-side code
   - Rotate periodically

2. **Email Content**
   - Never include sensitive passwords in emails
   - Use secure links with tokens for actions

3. **SMS Content**
   - Keep messages brief
   - Don't include sensitive data
   - Only for critical alerts

4. **Notification Preferences**
   - Users can only modify their own preferences
   - RLS policies enforce data isolation

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review application logs in Vercel
3. Check Supabase logs for database issues
4. Contact development team

---

**Implementation Date:** January 2025
**Version:** 1.0.0
**Status:** Production Ready


