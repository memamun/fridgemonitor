'use client';

import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { User, Building, Mail, Shield } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';

export default function ProfileSettingsPage() {
  const supabase = getSupabaseClient();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;

      const { data, error } = await supabase
        .from('user_profiles')
        .select(`
          *,
          branch:branches(name),
          organization:organizations(name)
        `)
        .eq('id', session.session.user.id)
        .single();

      if (error) {
        console.error('Error loading profile:', error);
        return;
      }

      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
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

  if (!profile) {
    return (
      <div className="bg-card border border-border rounded-lg p-6">
        <p className="text-muted-foreground">Profile not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* User Information */}
      <div className="bg-card border border-border rounded-lg p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <User className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">User Information</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Full Name
            </label>
            <p className="text-foreground font-medium">{profile.full_name || 'Not set'}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Email</label>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <p className="text-foreground font-medium">{profile.email}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Role</label>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <p className="text-foreground font-medium">{profile.role}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Organization Information */}
      <div className="bg-card border border-border rounded-lg p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Building className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Organization</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Organization
            </label>
            <p className="text-foreground font-medium">{profile.organization?.name || 'Not set'}</p>
          </div>

          {profile.branch && (
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">Branch</label>
              <p className="text-foreground font-medium">{profile.branch.name}</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded-md">
        <p className="text-sm text-blue-800 dark:text-blue-400">
          To update your profile information, please contact your administrator.
        </p>
      </div>
    </div>
  );
}

