# Quick Start Guide - Notification System

This guide will help you get the notification system up and running quickly.

## Prerequisites

- Supabase project configured
- Node.js and pnpm installed
- Access to your project's environment variables

## Step 1: Run Database Migrations

In your Supabase SQL Editor, run these migration files in order:

### 1.1 Notification Tables
```sql
-- Run: database/migrations/add_notification_tables.sql
-- This creates: notification_preferences, notification_queue, user_invitations
```

### 1.2 Reading Schedule Fields
```sql
-- Run: database/migrations/add_reading_schedule_fields.sql
-- This adds reading schedule tracking to fridges table
```

## Step 2: Configure Environment Variables

Add to your `.env.local` file:

```bash
# Required - Resend Email Service
RESEND_API_KEY=re_xxxxxxxxxxxxx
NOTIFICATION_FROM_EMAIL=alerts@yourdomain.com
ENABLE_EMAIL_NOTIFICATIONS=true

# Required - App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=generate-a-random-secret-key

# Optional - Twilio SMS Service
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+1234567890
ENABLE_SMS_NOTIFICATIONS=false
```

## Step 3: Set Up Resend

1. Go to [resend.com](https://resend.com) and create an account
2. **For Testing:** Use the provided sandbox domain (no verification needed)
3. **For Production:** Add and verify your domain:
   - Go to "Domains" in Resend dashboard
   - Click "Add Domain"
   - Add your domain (e.g., yourdomain.com)
   - Add the DNS records shown to your DNS provider
   - Wait for verification (usually 1-5 minutes)
4. Generate an API key:
   - Go to "API Keys"
   - Click "Create API Key"
   - Name it "Production" or "Development"
   - Copy the key and add to `.env.local`

## Step 4: Install Dependencies (Optional - SMS)

If you want SMS notifications:

```bash
pnpm add twilio
```

Set `ENABLE_SMS_NOTIFICATIONS=true` in your `.env.local`

## Step 5: Test the Application

### 5.1 Start Development Server
```bash
pnpm run dev
```

### 5.2 Test Email Notifications

1. Navigate to `http://localhost:3000/settings/notifications`
2. Ensure email notifications are enabled
3. Click "Send Test Email"
4. Check your inbox (including spam folder)
5. You should receive a test email

### 5.3 Test Temperature Alerts

1. Navigate to `http://localhost:3000/temperature-readings`
2. Select a fridge
3. Enter a temperature outside the acceptable range
4. Submit the reading
5. Check that:
   - An alert is created (view in `/alerts`)
   - An email notification is sent to managers

## Step 6: Configure Cron Jobs (Production Only)

### For Vercel Deployment:

The `vercel.json` file is already configured with cron jobs:

1. **Missed Readings Check** - Every 2 hours
2. **Notification Queue Processing** - Every 5 minutes

### Set Cron Secret in Vercel:

1. Go to your Vercel project settings
2. Navigate to "Environment Variables"
3. Add `CRON_SECRET` with the same value from your `.env.local`
4. Redeploy your application

### Manual Testing of Cron Jobs:

```bash
# Test missed readings check
curl -X POST http://localhost:3000/api/cron/check-missed-readings \
  -H "Authorization: Bearer your-cron-secret"

# Test notification queue processing
curl -X POST http://localhost:3000/api/notifications/process-queue \
  -H "Authorization: Bearer your-cron-secret"
```

## Step 7: Configure Notification Preferences

### For Each User:

1. Log in to the application
2. Navigate to Settings > Notifications
3. Configure preferences:
   - Toggle email/SMS notifications
   - Select which alert types to receive
   - Set quiet hours (optional)
   - Add phone number (if using SMS)
4. Click "Save Preferences"

## Features Available

### ✅ Temperature Alerts
- Automatic detection of out-of-range temperatures
- Instant email notifications to managers
- Configurable per-user preferences

### ✅ Missed Reading Alerts
- Automatic detection of missed temperature readings
- Scheduled checks every 2 hours
- Notifications to branch managers

### ✅ User Management (Admin)
- View all users
- Search and filter
- Activate/deactivate users
- View user statistics

### ✅ Audit Logs (Admin)
- Complete activity tracking
- Filterable by date, user, action
- CSV export for compliance
- Detailed before/after values

### ✅ Notification Preferences
- Per-user email/SMS toggles
- Alert type selection
- Quiet hours configuration
- Test notification feature

## Troubleshooting

### Issue: Emails Not Sending

**Check:**
1. `RESEND_API_KEY` is set correctly
2. `ENABLE_EMAIL_NOTIFICATIONS=true`
3. Domain is verified in Resend (for production)
4. Check Resend dashboard for delivery logs

**Solution:**
- For testing, use Resend's sandbox domain
- Check spam/junk folder
- Verify email address is correct

### Issue: SMS Not Sending

**Check:**
1. Twilio package is installed: `pnpm add twilio`
2. `ENABLE_SMS_NOTIFICATIONS=true`
3. Twilio credentials are correct
4. Phone number is in E.164 format (+1234567890)

**Solution:**
- Test credentials in Twilio console
- Check Twilio usage logs
- Ensure phone number has SMS capability

### Issue: Cron Jobs Not Running

**Check:**
1. `vercel.json` is in project root
2. `CRON_SECRET` is set in Vercel
3. Cron jobs are configured in Vercel dashboard

**Solution:**
- Check Vercel deployment logs
- Test cron endpoints manually
- Verify authorization header is correct

### Issue: Database Permission Errors

**Check:**
1. All migrations have been run
2. RLS policies are enabled
3. User has correct role assigned

**Solution:**
- Re-run migrations in Supabase SQL Editor
- Check user_profiles table for correct roles
- Verify organization_id and branch_id are set

## Next Steps

1. **Invite Users:**
   - Add users through user management interface
   - Assign appropriate roles
   - Configure their notification preferences

2. **Configure Fridges:**
   - Set reading schedules for each fridge
   - Configure grace periods
   - Set up expected reading times

3. **Monitor Alerts:**
   - Check dashboard for active alerts
   - Review notification delivery in Resend dashboard
   - Monitor cron job execution in Vercel logs

4. **Train Staff:**
   - Show how to record temperatures
   - Explain notification preferences
   - Demonstrate alert resolution

## Production Checklist

Before going to production:

- [ ] Database migrations run
- [ ] Domain verified in Resend
- [ ] Production API keys configured
- [ ] Cron jobs configured in Vercel
- [ ] All environment variables set
- [ ] Test email notifications
- [ ] Test temperature recording
- [ ] Test alert generation
- [ ] Test missed reading detection
- [ ] User roles configured
- [ ] Notification preferences set
- [ ] Train all users
- [ ] Monitor logs for first 24 hours

## Support

For issues:
1. Check application logs in Vercel dashboard
2. Check Supabase logs for database issues
3. Review Resend dashboard for email delivery
4. Check Twilio console for SMS delivery (if applicable)
5. Review this documentation

## Additional Resources

- `NOTIFICATIONS_IMPLEMENTATION.md` - Technical implementation details
- `IMPLEMENTATION_COMPLETE.md` - Feature completion summary
- `.env.example` - Environment variable template
- Resend documentation: https://resend.com/docs
- Twilio documentation: https://www.twilio.com/docs

---

**Last Updated:** January 2025  
**Version:** 1.0.0  
**Status:** Production Ready 🚀


