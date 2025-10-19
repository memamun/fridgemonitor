'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Fridge, FridgeType, FridgeStatus } from '@/lib/types/database';
import { Plus } from 'lucide-react';
import Input from '@/components/ui/Input';
import CustomSelect from '@/components/ui/CustomSelect';
import Portal from '@/components/ui/Portal';

export default function FridgeManagementPage() {
  const [fridges, setFridges] = useState<Fridge[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    fridge_id: '',
    type: 'Display' as FridgeType,
    location: '',
    min_temp: '',
    max_temp: '',
    status: 'Active' as FridgeStatus,
  });

  const supabase = getSupabaseClient();

  useEffect(() => {
    loadFridges();
  }, []);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showModal) {
        setShowModal(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showModal]);

  const loadFridges = async () => {
    const { data } = await supabase
      .from('fridges')
      .select('*, branch:branches(name)')
      .order('name');

    if (data) {
      setFridges(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        setError('You must be logged in');
        return;
      }

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('organization_id, branch_id')
        .eq('id', session.session.user.id)
        .single();

      if (!profile) {
        setError('User profile not found');
        return;
      }

      const { error: insertError } = await supabase.from('fridges').insert({
        ...formData,
        min_temp: parseFloat(formData.min_temp),
        max_temp: parseFloat(formData.max_temp),
        organization_id: profile.organization_id,
        branch_id: profile.branch_id!,
      });

      if (insertError) {
        setError(insertError.message);
        return;
      }

      setShowModal(false);
      setFormData({
        name: '',
        fridge_id: '',
        type: 'Display',
        location: '',
        min_temp: '',
        max_temp: '',
        status: 'Active',
      });
      loadFridges();
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this fridge?')) return;

    const { error } = await supabase
      .from('fridges')
      .update({ status: 'Inactive' })
      .eq('id', id);

    if (!error) {
      loadFridges();
    }
  };

  return (
    <div className="space-y-3 md:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-foreground mb-1">Fridge Management</h1>
          <p className="text-sm text-muted-foreground">Manage your temperature monitoring equipment</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-md hover:bg-primary/90 transition whitespace-nowrap font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Add New Fridge</span>
        </button>
      </div>

      <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="text-base font-semibold text-foreground mb-1">Registered Fridges</h2>
          <p className="text-sm text-muted-foreground">All fridges in your branch</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="bg-accent/50">
              <tr>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  ID
                </th>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Location
                </th>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Temperature Range
                </th>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {fridges.map((fridge) => (
                <tr key={fridge.id} className="hover:bg-accent/30 transition-colors">
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap align-middle">
                    <div className="text-xs md:text-sm font-medium text-foreground">{fridge.name}</div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap align-middle">
                    <div className="text-xs md:text-sm text-foreground">{fridge.fridge_id}</div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap align-middle">
                    <div className="text-xs md:text-sm text-foreground">{fridge.type}</div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap align-middle">
                    <div className="text-xs md:text-sm text-foreground">{fridge.location}</div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap align-middle">
                    <div className="text-xs md:text-sm text-muted-foreground">
                      {fridge.min_temp}°C to {fridge.max_temp}°C
                    </div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap align-middle">
                    <div className="flex items-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          fridge.status === 'Active'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-400'
                        }`}
                      >
                        {fridge.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-xs md:text-sm align-middle">
                    <div className="flex items-center">
                      {fridge.status === 'Active' && (
                        <button
                          onClick={() => handleDeactivate(fridge.id)}
                          className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 font-medium"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {fridges.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">No fridges registered yet</div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <Portal>
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="bg-card rounded-lg shadow-xl w-full max-w-lg border border-border max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit}>
              <div className="p-4 md:p-6 border-b border-border">
                <h2 id="modal-title" className="text-base md:text-lg font-semibold text-foreground">Add New Fridge</h2>
                <p className="text-xs md:text-sm text-muted-foreground">Enter the details for the new equipment</p>
              </div>

              <div className="p-4 md:p-6 space-y-4 form-container">
                {error && (
                  <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 rounded-md">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">
                      Fridge Name
                    </label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Dairy Display Fridge"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="fridge_id" className="block text-sm font-medium text-foreground mb-2">
                      Fridge ID
                    </label>
                    <Input
                      id="fridge_id"
                      value={formData.fridge_id}
                      onChange={(e) => setFormData({ ...formData, fridge_id: e.target.value })}
                      placeholder="e.g., DF-001"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="type" className="block text-sm font-medium text-foreground mb-2">
                    Type
                  </label>
                  <CustomSelect
                    value={formData.type}
                    onChange={(value) => setFormData({ ...formData, type: value as FridgeType })}
                    options={[
                      { value: 'Display', label: 'Display' },
                      { value: 'Storage', label: 'Storage' },
                      { value: 'Freezer', label: 'Freezer' }
                    ]}
                  />
                </div>

                <div>
                  <label htmlFor="location" className="block text-sm font-medium text-foreground mb-2">
                    Location
                  </label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Front of Store"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="min_temp" className="block text-sm font-medium text-foreground mb-2">
                      Min Temp (°C)
                    </label>
                    <Input
                      id="min_temp"
                      type="number"
                      step="0.1"
                      value={formData.min_temp}
                      onChange={(e) => setFormData({ ...formData, min_temp: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="max_temp" className="block text-sm font-medium text-foreground mb-2">
                      Max Temp (°C)
                    </label>
                    <Input
                      id="max_temp"
                      type="number"
                      step="0.1"
                      value={formData.max_temp}
                      onChange={(e) => setFormData({ ...formData, max_temp: e.target.value })}
                      placeholder="4"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 md:p-6 bg-accent/30 border-t border-border flex flex-col sm:flex-row justify-end gap-3 rounded-b-lg">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-border text-foreground rounded-md hover:bg-accent transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? 'Saving...' : 'Save Fridge'}
                </button>
              </div>
            </form>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
