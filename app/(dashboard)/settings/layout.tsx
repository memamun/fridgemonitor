import { Metadata } from 'next';
import Link from 'next/link';
import { Bell, User, Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Settings - Fridge Monitor',
  description: 'Manage your account settings and preferences',
};

const settingsNav = [
  {
    name: 'Notifications',
    href: '/settings/notifications',
    icon: Bell,
    description: 'Email and SMS notification preferences',
  },
  {
    name: 'Profile',
    href: '/settings/profile',
    icon: User,
    description: 'Update your personal information',
  },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-foreground mb-1">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-lg p-4">
            <nav className="space-y-1">
              {settingsNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-start gap-3 px-3 py-2 rounded-md hover:bg-accent transition-colors group"
                >
                  <item.icon className="h-5 w-5 text-muted-foreground group-hover:text-foreground mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-foreground">{item.name}</div>
                    <div className="text-xs text-muted-foreground">{item.description}</div>
                  </div>
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">{children}</div>
      </div>
    </div>
  );
}


