## 🔧 Fix Applied: PostgreSQL format() Issue

### Problem
The error "unrecognized format() type specifier '.'" was occurring because PostgreSQL's `format()` function was incorrectly interpreting the decimal format specifier `%.1f`.

### Solution
Replaced the problematic `format()` calls with string concatenation using `||` operator:

**Before:**
```sql
alert_message := format(
  '%s temperature is %.1f°C (below minimum of %.1f°C)',
  fridge_record.name,
  NEW.temperature,
  fridge_record.min_temp
);
```

**After:**
```sql
alert_message := fridge_record.name || ' temperature is ' || ROUND(NEW.temperature::numeric, 1) || '°C (below minimum of ' || ROUND(fridge_record.min_temp::numeric, 1) || '°C)';
```

### What to Do
1. **Go to your Supabase Dashboard**: https://supabase.com/dashboard/project/phggfkaqjtppokzqjttq
2. **Open SQL Editor**
3. **Run this SQL** to update the function:

```sql
-- Update the temperature alert function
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
```

4. **Click "Run"**

### After Fix
Now you should be able to:
- ✅ Record temperature readings without errors
- ✅ Get proper alert messages when temperatures are out of range
- ✅ See alerts generated correctly in the database

The temperature recording should work perfectly now! 🎉
