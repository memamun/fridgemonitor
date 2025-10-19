'use client';

import { useRouter } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabase/client';
import { LogOut } from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';

interface HeaderProps {
  userEmail?: string;
  userName?: string;
  branchName?: string;
}

export default function Header({ userEmail, userName, branchName }: HeaderProps) {
  const router = useRouter();
  const supabase = getSupabaseClient();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="bg-card border-b border-border px-4 md:px-6 py-3 sticky top-0 z-30">
      <div className="flex items-center justify-between min-w-0">
        <div className="flex-1 min-w-0 lg:ml-0 ml-16">
          <h2 className="text-base md:text-lg font-semibold text-foreground truncate">
            Welcome back, {userName || 'HQ Administrator'}
          </h2>
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {userEmail || 'Hq Admin'} • {branchName || 'Branch-1'}
          </p>
        </div>

        <div className="flex items-center space-x-2 md:space-x-3 flex-shrink-0 ml-4">
          <ThemeToggle />
          <button
            onClick={handleSignOut}
            className="hidden sm:flex items-center space-x-2 px-3 md:px-4 py-2 text-foreground hover:bg-accent rounded-lg transition whitespace-nowrap"
          >
            <span>Sign Out</span>
            <LogOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleSignOut}
            className="sm:hidden flex items-center justify-center w-10 h-10 text-foreground hover:bg-accent rounded-full transition"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
