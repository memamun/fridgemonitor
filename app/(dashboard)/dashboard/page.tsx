import { createServerSupabaseClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { RefrigeratorIcon, Thermometer, AlertTriangle, TrendingDown } from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import AlertBadge from '@/components/ui/AlertBadge';
import { formatDateTime, formatTemperature } from '@/lib/utils/format';

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  // Fetch dashboard statistics
  const { data: stats } = await supabase.rpc('get_dashboard_stats', {
    user_id_param: session.user.id,
  });

  const dashboardStats = stats?.[0] || {
    total_fridges: 0,
    todays_readings: 0,
    active_alerts: 0,
    out_of_range_count: 0,
  };

  // Fetch recent temperature readings
  const { data: recentReadings } = await supabase
    .from('temperature_readings')
    .select('*, fridge:fridges(name, location, type, min_temp, max_temp)')
    .order('recorded_at', { ascending: false })
    .limit(5);

  // Fetch active alerts
  const { data: activeAlerts } = await supabase
    .from('alerts')
    .select('*, fridge:fridges(name, location)')
    .eq('status', 'Active')
    .order('created_at', { ascending: false })
    .limit(5);

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-foreground mb-1">Dashboard</h1>
        <p className="text-sm md:text-base text-muted-foreground">Overview of your fridge monitoring system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard
          title="Total Fridges"
          value={dashboardStats.total_fridges}
          subtitle="Active monitoring units"
          icon={RefrigeratorIcon}
          iconColor="text-blue-600 dark:text-blue-400"
          iconBg="bg-blue-50 dark:bg-blue-900/20"
        />
        <StatCard
          title="Today's Readings"
          value={dashboardStats.todays_readings}
          subtitle="Temperature recordings"
          icon={Thermometer}
          iconColor="text-green-600 dark:text-green-400"
          iconBg="bg-green-50 dark:bg-green-900/20"
        />
        <StatCard
          title="Active Alerts"
          value={dashboardStats.active_alerts}
          subtitle="Requiring attention"
          icon={AlertTriangle}
          iconColor="text-red-600 dark:text-red-400"
          iconBg="bg-red-50 dark:bg-red-900/20"
        />
        <StatCard
          title="Out of Range"
          value={dashboardStats.out_of_range_count}
          subtitle="This week"
          icon={TrendingDown}
          iconColor="text-orange-600 dark:text-orange-400"
          iconBg="bg-orange-50 dark:bg-orange-900/20"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Recent Temperature Readings */}
        <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
          <div className="p-4 md:p-6 border-b border-border">
            <h2 className="text-base md:text-lg font-semibold text-foreground">Recent Temperature Readings</h2>
            <p className="text-xs md:text-sm text-muted-foreground">Latest temperature recordings from your fridges</p>
          </div>
          <div className="divide-y divide-border">
            {recentReadings && recentReadings.length > 0 ? (
              recentReadings.map((reading: any) => {
                const fridge = reading.fridge;
                const isOutOfRange = fridge && (
                  reading.temperature < fridge.min_temp || 
                  reading.temperature > fridge.max_temp
                );
                
                return (
                  <div key={reading.id} className="p-3 md:p-4 hover:bg-accent/50 transition-colors">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground truncate">{reading.fridge?.name}</h3>
                        <p className="text-xs md:text-sm text-muted-foreground truncate">{reading.fridge?.location}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-base md:text-lg font-semibold ${
                          isOutOfRange 
                            ? 'text-red-600 dark:text-red-400' 
                            : 'text-green-600 dark:text-green-400'
                        }`}>
                          {formatTemperature(reading.temperature)}
                        </p>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(reading.recorded_at).split(',')[1]?.trim() || formatDateTime(reading.recorded_at)}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No temperature readings yet
              </div>
            )}
          </div>
        </div>

        {/* Active Alerts */}
        <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
          <div className="p-4 md:p-6 border-b border-border">
            <h2 className="text-base md:text-lg font-semibold text-foreground">Active Alerts</h2>
            <p className="text-xs md:text-sm text-muted-foreground">Issues requiring immediate attention</p>
          </div>
          <div className="divide-y divide-border">
            {activeAlerts && activeAlerts.length > 0 ? (
              activeAlerts.map((alert: any) => (
                <div key={alert.id} className="p-3 md:p-4 hover:bg-accent/50 transition-colors">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-medium text-foreground flex-1 min-w-0 truncate">{alert.fridge?.name}</h3>
                    <AlertBadge severity={alert.severity} />
                  </div>
                  <p className="text-xs md:text-sm text-foreground mb-2 line-clamp-2">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(alert.created_at)}</p>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No active alerts
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
