export type UserRole = 'hq_admin' | 'branch_manager' | 'store_staff';
export type FridgeType = 'Display' | 'Freezer' | 'Cold Room' | 'Walk-in Cooler';
export type FridgeStatus = 'Active' | 'Inactive' | 'Maintenance';
export type AlertType = 'temperature_high' | 'temperature_low' | 'missed_reading' | 'equipment_failure';
export type AlertSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type AlertStatus = 'Active' | 'Resolved' | 'Acknowledged';

export interface Organization {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  organization_id: string;
  name: string;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  organization_id: string;
  branch_id: string | null;
  created_at: string;
  updated_at: string;
  organization?: Organization;
  branch?: Branch;
}

export interface Fridge {
  id: string;
  organization_id: string;
  branch_id: string;
  fridge_id: string;
  name: string;
  type: FridgeType;
  location: string;
  min_temp: number;
  max_temp: number;
  status: FridgeStatus;
  created_at: string;
  updated_at: string;
  branch?: Branch;
}

export interface TemperatureReading {
  id: string;
  organization_id: string;
  branch_id: string;
  fridge_id: string;
  user_id: string;
  temperature: number;
  notes: string | null;
  recorded_at: string;
  created_at: string;
  fridge?: Fridge;
  user?: UserProfile;
}

export interface Alert {
  id: string;
  organization_id: string;
  branch_id: string;
  fridge_id: string;
  reading_id: string | null;
  alert_type: AlertType;
  severity: AlertSeverity;
  message: string;
  status: AlertStatus;
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  fridge?: Fridge;
  reading?: TemperatureReading;
}

export interface AuditLog {
  id: string;
  organization_id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface DashboardStats {
  total_fridges: number;
  todays_readings: number;
  active_alerts: number;
  out_of_range_count: number;
}
