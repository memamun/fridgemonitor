'use client';

import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Bell, Mail, Phone, Clock, Send } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';

interface NotificationPreferences {
  email_enabled: boolean;
  sms_enabled: boolean;
  phone_number: string;
  alert_threshold: boolean;
  alert_missed: boolean;
  alert_summary: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
}

export default function NotificationSettingsPage() {
  const supabase = getSupabaseClient();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingSending, setTestingSending] = useState(false);

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    email_enabled: true,
    sms_enabled: false,
    phone_number: '',
    alert_threshold: true,
    alert_missed: true,
    alert_summary: false,
    quiet_hours_start: '',
    quiet_hours_end: '',
  });

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;

      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', session.session.user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading preferences:', error);
        return;
      }

      if (data) {
        setPreferences({
          email_enabled: data.email_enabled ?? true,
          sms_enabled: data.sms_enabled ?? false,
          phone_number: data.phone_number ?? '',
          alert_threshold: data.alert_threshold ?? true,
          alert_missed: data.alert_missed ?? true,
          alert_summary: data.alert_summary ?? false,
          quiet_hours_start: data.quiet_hours_start ?? '',
          quiet_hours_end: data.quiet_hours_end ?? '',
        });
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        toast.error('You must be logged in');
        return;
      }

      const { error } = await supabase.from('notification_preferences').upsert({
        user_id: session.session.user.id,
        ...preferences,
      });

      if (error) {
        toast.error('Failed to save preferences');
        console.error('Error saving preferences:', error);
        return;
      }

      toast.success('Preferences saved successfully');
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      setTestingSending(true);
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user.email) {
        toast.error('No email found');
        return;
      }

      const response = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'email',
          recipient: session.session.user.email,
          subject: 'Test Notification',
          message: '<p>This is a test notification from Fridge Monitor.</p>',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Test notification sent! Check your email.');
      } else {
        toast.error(data.error || 'Failed to send test notification');
      }
    } catch (error) {
      console.error('Error sending test notification:', error);
      toast.error('Failed to send test notification');
    } finally {
      setTestingSending(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-accent rounded w-1/4"></div>
          <div className="h-10 bg-accent rounded"></div>
          <div className="h-10 bg-accent rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Notification Methods */}
      <div className="bg-card border border-border rounded-lg p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Notification Methods</h2>
        </div>

        <div className="space-y-4">
          {/* Email Notifications */}
          <div className="flex items-start justify-between p-4 bg-accent/50 rounded-lg">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <h3 className="font-medium text-foreground">Email Notifications</h3>
                <p className="text-sm text-muted-foreground">
                  Receive alerts and reports via email
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_enabled}
                onChange={(e) =>
                  setPreferences({ ...preferences, email_enabled: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* SMS Notifications */}
          <div className="flex items-start justify-between p-4 bg-accent/50 rounded-lg">
            <div className="flex items-start gap-3 flex-1">
              <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                <h3 className="font-medium text-foreground">SMS Notifications</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Receive critical alerts via SMS
                </p>
                {preferences.sms_enabled && (
                  <input
                    type="tel"
                    placeholder="+1234567890"
                    value={preferences.phone_number}
                    onChange={(e) =>
                      setPreferences({ ...preferences, phone_number: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                )}
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer ml-4">
              <input
                type="checkbox"
                checked={preferences.sms_enabled}
                onChange={(e) =>
                  setPreferences({ ...preferences, sms_enabled: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Alert Types */}
      <div className="bg-card border border-border rounded-lg p-4 md:p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Alert Types</h2>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 bg-accent/30 rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
            <span className="text-sm text-foreground">Temperature threshold alerts</span>
            <input
              type="checkbox"
              checked={preferences.alert_threshold}
              onChange={(e) =>
                setPreferences({ ...preferences, alert_threshold: e.target.checked })
              }
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-accent/30 rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
            <span className="text-sm text-foreground">Missed reading alerts</span>
            <input
              type="checkbox"
              checked={preferences.alert_missed}
              onChange={(e) =>
                setPreferences({ ...preferences, alert_missed: e.target.checked })
              }
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-accent/30 rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
            <span className="text-sm text-foreground">Daily summary reports</span>
            <input
              type="checkbox"
              checked={preferences.alert_summary}
              onChange={(e) =>
                setPreferences({ ...preferences, alert_summary: e.target.checked })
              }
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
            />
          </label>
        </div>
      </div>

      {/* Quiet Hours */}
      <div className="bg-card border border-border rounded-lg p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Quiet Hours</h2>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          You won't receive non-critical notifications during these hours
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Start Time</label>
            <input
              type="time"
              value={preferences.quiet_hours_start}
              onChange={(e) =>
                setPreferences({ ...preferences, quiet_hours_start: e.target.value })
              }
              className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">End Time</label>
            <input
              type="time"
              value={preferences.quiet_hours_end}
              onChange={(e) =>
                setPreferences({ ...preferences, quiet_hours_end: e.target.value })
              }
              className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 bg-primary text-primary-foreground px-4 py-2.5 rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>

        <button
          onClick={handleTestNotification}
          disabled={testingSending || !preferences.email_enabled}
          className="flex items-center justify-center gap-2 px-4 py-2.5 border border-border text-foreground rounded-md hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="h-4 w-4" />
          {testingSending ? 'Sending...' : 'Send Test Email'}
        </button>
      </div>
    </div>
  );
}

