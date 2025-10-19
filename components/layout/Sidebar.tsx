'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Thermometer, 
  RefrigeratorIcon, 
  AlertTriangle, 
  FileText,
  Settings,
  Users
} from 'lucide-react';
import { formatRole } from '@/lib/utils/roles';

interface NavItem {
  name: string;
  href: string;
  icon: any;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Temperature Readings', href: '/temperature-readings', icon: Thermometer },
  { name: 'Fridge Management', href: '/fridge-management', icon: RefrigeratorIcon },
  { name: 'Alerts', href: '/alerts', icon: AlertTriangle },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'User Management', href: '/admin/users', icon: Users, adminOnly: true },
  { name: 'Audit Logs', href: '/admin/audit-logs', icon: FileText, adminOnly: true },
  { name: 'Settings', href: '/settings/notifications', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex w-64 bg-card border-r border-border h-screen flex-col sticky top-0 overflow-hidden">
      <div className="p-4 flex-shrink-0">
        <Link href="/dashboard" className="flex items-center space-x-3">
          <div className="bg-primary rounded-lg p-2">
            <Thermometer className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground">Fridge Monitor</h1>
            <p className="text-xs text-muted-foreground">HQ Administrator</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-3 overflow-y-auto">
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground hover:shadow-sm'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm font-medium whitespace-nowrap">{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
