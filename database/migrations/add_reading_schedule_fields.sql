-- Migration: Add reading schedule fields to fridges table
-- Description: Add fields to track expected reading schedules for missed reading detection

-- Add reading schedule fields to fridges table
ALTER TABLE fridges
ADD COLUMN IF NOT EXISTS reading_frequency VARCHAR(20) DEFAULT 'daily' CHECK (reading_frequency IN ('hourly', 'daily', 'twice-daily', 'custom')),
ADD COLUMN IF NOT EXISTS reading_times TIME[] DEFAULT ARRAY['14:00:00']::TIME[],
ADD COLUMN IF NOT EXISTS grace_period_minutes INTEGER DEFAULT 60,
ADD COLUMN IF NOT EXISTS last_reading_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN fridges.reading_frequency IS 'Expected frequency of temperature readings';
COMMENT ON COLUMN fridges.reading_times IS 'Array of expected reading times (e.g., [09:00, 17:00])';
COMMENT ON COLUMN fridges.grace_period_minutes IS 'Grace period in minutes before a reading is considered missed';
COMMENT ON COLUMN fridges.last_reading_at IS 'Timestamp of the last temperature reading (auto-updated)';

-- Create function to update last_reading_at when a new temperature reading is recorded
CREATE OR REPLACE FUNCTION update_fridge_last_reading()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE fridges
  SET last_reading_at = NEW.recorded_at
  WHERE id = NEW.fridge_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update last_reading_at
DROP TRIGGER IF EXISTS update_fridge_last_reading_trigger ON temperature_readings;
CREATE TRIGGER update_fridge_last_reading_trigger
  AFTER INSERT ON temperature_readings
  FOR EACH ROW
  EXECUTE FUNCTION update_fridge_last_reading();

-- Initialize last_reading_at for existing fridges
UPDATE fridges f
SET last_reading_at = (
  SELECT MAX(recorded_at)
  FROM temperature_readings tr
  WHERE tr.fridge_id = f.id
)
WHERE last_reading_at IS NULL;

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS idx_fridges_last_reading_at ON fridges(last_reading_at);
CREATE INDEX IF NOT EXISTS idx_fridges_status_reading_frequency ON fridges(status, reading_frequency);


