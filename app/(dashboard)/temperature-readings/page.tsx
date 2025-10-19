'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Fridge } from '@/lib/types/database';
import { formatTimeAgo, formatTemperature } from '@/lib/utils/format';
import { Check, AlertTriangle } from 'lucide-react';
import Input from '@/components/ui/Input';
import CustomSelect from '@/components/ui/CustomSelect';
import Textarea from '@/components/ui/Textarea';

export default function TemperatureReadingsPage() {
  const [fridges, setFridges] = useState<Fridge[]>([]);
  const [selectedFridge, setSelectedFridge] = useState<string>('');
  const [temperature, setTemperature] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [todaysReadings, setTodaysReadings] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const supabase = getSupabaseClient();

  useEffect(() => {
    loadFridges();
    loadTodaysReadings();
  }, []);

  const loadFridges = async () => {
    const { data } = await supabase
      .from('fridges')
      .select('*')
      .eq('status', 'Active')
      .order('name');
    
    if (data) {
      setFridges(data);
    }
  };

  const loadTodaysReadings = async () => {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('temperature_readings')
      .select('*, fridge:fridges(name, location, fridge_id)')
      .gte('recorded_at', `${today}T00:00:00`)
      .order('recorded_at', { ascending: false });
    
    if (data) {
      setTodaysReadings(data);
    }
  };

  const selectedFridgeData = fridges.find((f) => f.id === selectedFridge);

  const validateTemperature = (temp: number) => {
    if (!selectedFridgeData) return true;
    return temp >= selectedFridgeData.min_temp && temp <= selectedFridgeData.max_temp;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setShowAlert(false);
    setLoading(true);

    try {
      const temp = parseFloat(temperature);

      if (isNaN(temp)) {
        setError('Please enter a valid temperature');
        return;
      }

      // Call API endpoint to record temperature
      const response = await fetch('/api/temperature-readings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fridge_id: selectedFridge,
          temperature: temp,
          notes: notes || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to record temperature');
        return;
      }

      // Check if out of range
      if (data.isOutOfRange) {
        setShowAlert(true);
        setAlertMessage(
          `Temperature of ${formatTemperature(temp)} recorded for ${selectedFridgeData?.name} [OUT OF RANGE!] Alert created and managers notified.`
        );
      }

      setSuccess(data.message || 'Reading Recorded!');
      setTemperature('');
      setNotes('');
      setSelectedFridge('');
      loadTodaysReadings();

      setTimeout(() => {
        setSuccess('');
        setShowAlert(false);
      }, 5000);
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 md:space-y-4">
      <div>
        <h1 className="text-lg md:text-xl font-bold text-foreground mb-1">Temperature Readings</h1>
        <p className="text-sm text-muted-foreground">Record temperature readings for your fridges</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
        {/* Record New Reading */}
        <div className="lg:col-span-2 bg-card rounded-lg shadow-sm border border-border p-4">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-foreground mb-1">Record New Reading</h2>
            <p className="text-sm text-muted-foreground">Enter temperature data for monitoring</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 form-container">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Select Fridge
              </label>
              <CustomSelect
                value={selectedFridge}
                onChange={setSelectedFridge}
                placeholder="Choose a fridge..."
                options={fridges.map((fridge) => ({
                  value: fridge.id,
                  label: `${fridge.name} (${fridge.fridge_id}) - ${fridge.location}`
                }))}
              />
            </div>

            {selectedFridgeData && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-3 md:p-4">
                <p className="text-xs md:text-sm text-blue-800 dark:text-blue-200 mb-1">
                  <span className="font-medium">Temperature Range:</span> {selectedFridgeData.min_temp}°C to {selectedFridgeData.max_temp}°C
                </p>
                <p className="text-xs md:text-sm text-blue-800 dark:text-blue-200">
                  <span className="font-medium">Type:</span> {selectedFridgeData.type}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Temperature (°C)
              </label>
              <Input
                type="number"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                placeholder="Enter temperature reading"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Notes (Optional)
              </label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional observations..."
                rows={3}
              />
            </div>

            {error && (
              <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 rounded-md">
                {error}
              </div>
            )}
            {success && (
              <div className="text-sm text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-3 rounded-md">
                {success}
              </div>
            )}
            {showAlert && (
              <div className="text-sm text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 p-3 rounded-md">
                {alertMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 px-4 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Recording...' : 'Record Temperature'}
            </button>
          </form>
        </div>

        {/* Today's Progress */}
        <div className="lg:col-span-1 bg-card rounded-lg shadow-sm border border-border p-4">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-foreground mb-1">Today's Progress</h2>
            <p className="text-sm text-muted-foreground">Temperature readings recorded today</p>
          </div>

          {todaysReadings.length > 0 ? (
            <div className="space-y-2">
              {todaysReadings.map((reading) => (
                <div key={reading.id} className="flex items-center justify-between border-b border-border pb-2 last:border-b-0 last:pb-0">
                  <div className="flex-1 min-w-0 mr-2">
                    <p className="font-medium text-foreground text-sm truncate">{reading.fridge.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{reading.fridge.location}</p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Check size={14} className="text-green-500 dark:text-green-400" />
                    <div className="text-right">
                      <p className="text-xs font-medium text-green-600 dark:text-green-400">Recorded</p>
                      <p className="text-xs text-muted-foreground whitespace-nowrap">{formatTimeAgo(reading.recorded_at)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground text-sm">No readings recorded yet today.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
