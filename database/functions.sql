-- Function to automatically create alerts for out-of-range temperature readings
CREATE OR REPLACE FUNCTION check_temperature_alert()
RETURNS TRIGGER AS $$
DECLARE
  fridge_record RECORD;
  alert_severity VARCHAR(50);
  alert_message TEXT;
BEGIN
  -- Get fridge details
  SELECT * INTO fridge_record FROM fridges WHERE id = NEW.fridge_id;
  
  -- Check if temperature is out of range
  IF NEW.temperature < fridge_record.min_temp THEN
    -- Temperature too low
    IF NEW.temperature < (fridge_record.min_temp - 5) THEN
      alert_severity := 'Critical';
    ELSIF NEW.temperature < (fridge_record.min_temp - 3) THEN
      alert_severity := 'High';
    ELSE
      alert_severity := 'Medium';
    END IF;
    
    alert_message := fridge_record.name || ' temperature is ' || ROUND(NEW.temperature::numeric, 1) || '°C (below minimum of ' || ROUND(fridge_record.min_temp::numeric, 1) || '°C)';
    
    -- Insert alert
    INSERT INTO alerts (
      organization_id,
      branch_id,
      fridge_id,
      reading_id,
      alert_type,
      severity,
      message,
      status
    ) VALUES (
      NEW.organization_id,
      NEW.branch_id,
      NEW.fridge_id,
      NEW.id,
      'temperature_low',
      alert_severity,
      alert_message,
      'Active'
    );
    
  ELSIF NEW.temperature > fridge_record.max_temp THEN
    -- Temperature too high
    IF NEW.temperature > (fridge_record.max_temp + 5) THEN
      alert_severity := 'Critical';
    ELSIF NEW.temperature > (fridge_record.max_temp + 3) THEN
      alert_severity := 'High';
    ELSE
      alert_severity := 'Medium';
    END IF;
    
    alert_message := fridge_record.name || ' temperature is ' || ROUND(NEW.temperature::numeric, 1) || '°C (above maximum of ' || ROUND(fridge_record.max_temp::numeric, 1) || '°C)';
    
    -- Insert alert
    INSERT INTO alerts (
      organization_id,
      branch_id,
      fridge_id,
      reading_id,
      alert_type,
      severity,
      message,
      status
    ) VALUES (
      NEW.organization_id,
      NEW.branch_id,
      NEW.fridge_id,
      NEW.id,
      'temperature_high',
      alert_severity,
      alert_message,
      'Active'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to check temperature after insert
CREATE TRIGGER temperature_alert_trigger
  AFTER INSERT ON temperature_readings
  FOR EACH ROW
  EXECUTE FUNCTION check_temperature_alert();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add update triggers to relevant tables
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_branches_updated_at
  BEFORE UPDATE ON branches
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fridges_updated_at
  BEFORE UPDATE ON fridges
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to get dashboard statistics
CREATE OR REPLACE FUNCTION get_dashboard_stats(user_id_param UUID)
RETURNS TABLE (
  total_fridges BIGINT,
  todays_readings BIGINT,
  active_alerts BIGINT,
  out_of_range_count BIGINT
) AS $$
DECLARE
  user_org_id UUID;
  user_branch_id UUID;
  user_role VARCHAR(50);
BEGIN
  -- Get user details
  SELECT organization_id, branch_id, role 
  INTO user_org_id, user_branch_id, user_role
  FROM user_profiles 
  WHERE id = user_id_param;
  
  -- Total fridges
  IF user_role = 'hq_admin' OR user_role = 'branch_manager' THEN
    SELECT COUNT(*) INTO total_fridges
    FROM fridges
    WHERE organization_id = user_org_id
    AND status = 'Active';
  ELSE
    SELECT COUNT(*) INTO total_fridges
    FROM fridges
    WHERE organization_id = user_org_id
    AND branch_id = user_branch_id
    AND status = 'Active';
  END IF;
  
  -- Today's readings
  IF user_role = 'hq_admin' OR user_role = 'branch_manager' THEN
    SELECT COUNT(*) INTO todays_readings
    FROM temperature_readings
    WHERE organization_id = user_org_id
    AND DATE(recorded_at) = CURRENT_DATE;
  ELSE
    SELECT COUNT(*) INTO todays_readings
    FROM temperature_readings
    WHERE organization_id = user_org_id
    AND branch_id = user_branch_id
    AND DATE(recorded_at) = CURRENT_DATE;
  END IF;
  
  -- Active alerts
  IF user_role = 'hq_admin' OR user_role = 'branch_manager' THEN
    SELECT COUNT(*) INTO active_alerts
    FROM alerts
    WHERE organization_id = user_org_id
    AND status = 'Active';
  ELSE
    SELECT COUNT(*) INTO active_alerts
    FROM alerts
    WHERE organization_id = user_org_id
    AND branch_id = user_branch_id
    AND status = 'Active';
  END IF;
  
  -- Out of range count
  IF user_role = 'hq_admin' OR user_role = 'branch_manager' THEN
    SELECT COUNT(*) INTO out_of_range_count
    FROM temperature_readings tr
    JOIN fridges f ON tr.fridge_id = f.id
    WHERE tr.organization_id = user_org_id
    AND DATE(tr.recorded_at) = CURRENT_DATE
    AND (tr.temperature < f.min_temp OR tr.temperature > f.max_temp);
  ELSE
    SELECT COUNT(*) INTO out_of_range_count
    FROM temperature_readings tr
    JOIN fridges f ON tr.fridge_id = f.id
    WHERE tr.organization_id = user_org_id
    AND tr.branch_id = user_branch_id
    AND DATE(tr.recorded_at) = CURRENT_DATE
    AND (tr.temperature < f.min_temp OR tr.temperature > f.max_temp);
  END IF;
  
  RETURN QUERY SELECT total_fridges, todays_readings, active_alerts, out_of_range_count;
END;
$$ LANGUAGE plpgsql;
