import { createServerSupabaseClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function TestPage() {
  const supabase = createServerSupabaseClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  // Test 1: Get user profile
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();

  // Test 2: Try to get fridges directly
  const { data: fridges, error: fridgesError } = await supabase
    .from('fridges')
    .select('*');

  // Test 3: Call the function
  const { data: stats, error: statsError } = await supabase
    .rpc('get_dashboard_stats', {
      user_id_param: session.user.id,
    });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Debug Page</h1>
      
      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-bold mb-2">Session User ID</h2>
        <pre className="bg-gray-100 p-2 rounded">{session.user.id}</pre>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-bold mb-2">User Profile</h2>
        {profileError && <p className="text-red-600">Error: {profileError.message}</p>}
        <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
          {JSON.stringify(profile, null, 2)}
        </pre>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-bold mb-2">Fridges Query</h2>
        {fridgesError && <p className="text-red-600">Error: {fridgesError.message}</p>}
        <p className="mb-2">Count: {fridges?.length || 0}</p>
        <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
          {JSON.stringify(fridges, null, 2)}
        </pre>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-bold mb-2">Dashboard Stats Function</h2>
        {statsError && <p className="text-red-600">Error: {statsError.message}</p>}
        <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
          {JSON.stringify(stats, null, 2)}
        </pre>
      </div>
    </div>
  );
}
