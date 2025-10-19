import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ROLES, canAccessAdminPanel } from '@/lib/utils/roles';

export const metadata: Metadata = {
  title: 'Admin - Fridge Monitor',
  description: 'Administrative functions',
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerSupabaseClient();

  // Check authentication
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  // Check if user has admin role
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', session.user.id)
    .single();

  if (!profile || !canAccessAdminPanel(profile.role)) {
    redirect('/dashboard');
  }

  return <>{children}</>;
}


