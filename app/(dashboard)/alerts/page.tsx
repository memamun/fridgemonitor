'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Alert, AlertSeverity } from '@/lib/types/database';
import AlertBadge from '@/components/ui/AlertBadge';
import { formatDateTime } from '@/lib/utils/format';
import { AlertTriangle } from 'lucide-react';

interface AlertWithFridge extends Omit<Alert, 'fridge'> {
  fridge?: {
    name: string;
    location: string;
  };
}

export default function AlertsPage() {
  const [activeAlerts, setActiveAlerts] = useState<AlertWithFridge[]>([]);
  const [resolvedAlerts, setResolvedAlerts] = useState<AlertWithFridge[]>([]);
  const [stats, setStats] = useState({
    critical: 0,
    high: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseClient();

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    // Load active alerts
    const { data: active } = await supabase
      .from('alerts')
      .select('*, fridge:fridges(name, location)')
      .eq('status', 'Active')
      .order('created_at', { ascending: false });

    if (active) {
      setActiveAlerts(active);
      
      // Calculate stats
      const critical = active.filter((a) => a.severity === 'Critical').length;
      const high = active.filter((a) => a.severity === 'High').length;
      
      setStats({
        critical,
        high,
        total: active.length,
      });
    }

    // Load recently resolved alerts
    const { data: resolved } = await supabase
      .from('alerts')
      .select('*, fridge:fridges(name, location)')
      .eq('status', 'Resolved')
      .order('resolved_at', { ascending: false })
      .limit(10);

    if (resolved) {
      setResolvedAlerts(resolved);
    }
  };

  const handleResolve = async (alertId: string) => {
    setLoading(true);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;

      const { error } = await supabase
        .from('alerts')
        .update({
          status: 'Resolved',
          resolved_at: new Date().toISOString(),
          resolved_by: session.session.user.id,
        })
        .eq('id', alertId);

      if (!error) {
        loadAlerts();
      }
    } finally {
      setLoading(false);
    }
  };

  const getAlertIcon = (severity: AlertSeverity) => {
    const colors: Record<AlertSeverity, string> = {
      Critical: 'text-red-600',
      High: 'text-orange-600',
      Medium: 'text-yellow-600',
      Low: 'text-blue-600',
    };

    return <AlertTriangle className={`w-5 h-5 ${colors[severity]}`} />;
  };

  return (
    <div className="space-y-3 md:space-y-4">
      <div>
        <h1 className="text-lg md:text-xl font-bold text-foreground mb-1">
          Alerts & Notifications
        </h1>
        <p className="text-sm text-muted-foreground">
          Monitor and manage system alerts
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        <div className="bg-card rounded-lg shadow-sm border border-border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                Critical Alerts
              </p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.critical}</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-sm border border-border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                High Priority
              </p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.high}</p>
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-2.5">
              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-sm border border-border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                Total Active
              </p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.total}</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2.5">
              <AlertTriangle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Active Alerts */}
      <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="text-base font-semibold text-foreground mb-1">
            Active Alerts
          </h2>
          <p className="text-sm text-muted-foreground">
            Alerts requiring immediate attention
          </p>
        </div>

        <div className="divide-y divide-border">
          {activeAlerts.length > 0 ? (
            activeAlerts.map((alert) => {
              const bgColor: Record<AlertSeverity, string> = {
                Critical: 'bg-red-50 border-l-4 border-red-500 dark:bg-red-900/20 dark:border-red-600',
                High: 'bg-orange-50 border-l-4 border-orange-500 dark:bg-orange-900/20 dark:border-orange-600',
                Medium: 'bg-yellow-50 border-l-4 border-yellow-500 dark:bg-yellow-900/20 dark:border-yellow-600',
                Low: 'bg-blue-50 border-l-4 border-blue-500 dark:bg-blue-900/20 dark:border-blue-600',
              };
              const bgColorClass = bgColor[alert.severity];

              return (
                <div key={alert.id} className={`p-4 md:p-6 ${bgColorClass}`}>
                  <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {getAlertIcon(alert.severity)}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <h3 className="font-semibold text-foreground truncate">
                            {alert.fridge?.name}
                          </h3>
                          <AlertBadge severity={alert.severity} />
                        </div>
                        <p className="text-xs md:text-sm text-foreground mb-2">
                          {alert.message}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(alert.created_at)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleResolve(alert.id)}
                      disabled={loading}
                      className="w-full sm:w-auto px-4 py-2 bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800 text-white text-sm font-medium rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 md:p-12 text-center text-muted-foreground">
              <AlertTriangle className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-sm">No active alerts</p>
            </div>
          )}
        </div>
      </div>

      {/* Recently Resolved */}
      <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
        <div className="p-4 md:p-6 border-b border-border">
          <h2 className="text-base md:text-lg font-semibold text-foreground mb-1">
            Recently Resolved
          </h2>
          <p className="text-xs md:text-sm text-muted-foreground">
            Alerts that have been addressed
          </p>
        </div>

        <div className="divide-y divide-border">
          {resolvedAlerts.length > 0 ? (
            resolvedAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 md:p-6 bg-accent/30 hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {getAlertIcon(alert.severity)}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-semibold text-foreground truncate">
                          {alert.fridge?.name}
                        </h3>
                        <AlertBadge severity={alert.severity} />
                      </div>
                      <p className="text-xs md:text-sm text-foreground mb-2">
                        {alert.message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Resolved {alert.resolved_at ? formatDateTime(alert.resolved_at) : 'Unknown'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 md:p-12 text-center text-muted-foreground">
              <p className="text-sm">No recently resolved alerts</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
