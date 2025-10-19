import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    
    // Try to sign in
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return NextResponse.json({ 
        error: 'Authentication failed', 
        details: error.message 
      }, { status: 401 });
    }

    if (!data.user) {
      return NextResponse.json({ 
        error: 'No user returned' 
      }, { status: 401 });
    }

    // Test user profile access with more detailed error logging
    console.log('Testing profile access for user:', data.user.id);
    
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    console.log('Profile query result:', { profile, profileError });

    if (profileError) {
      console.error('Profile access error details:', profileError);
      return NextResponse.json({ 
        error: 'Profile access failed', 
        details: profileError.message,
        code: profileError.code,
        hint: profileError.hint,
        user_id: data.user.id 
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
      profile: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
        status: profile.status,
      }
    });

  } catch (error) {
    console.error('Test login error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
