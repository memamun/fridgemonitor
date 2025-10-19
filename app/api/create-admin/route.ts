import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();
    
    // Create a new admin user using the admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'test@fridge.com',
      password: 'admin123',
      email_confirm: true,
      user_metadata: {
        full_name: 'Test Admin',
      },
    });

    if (authError) {
      return NextResponse.json({ 
        error: 'Failed to create auth user', 
        details: authError.message 
      }, { status: 500 });
    }

    if (!authData.user) {
      return NextResponse.json({ 
        error: 'No user returned from auth creation' 
      }, { status: 500 });
    }

    // Create user profile
    const { error: profileError } = await supabase
      .from('user_profiles')
      .insert({
        id: authData.user.id,
        email: 'test@fridge.com',
        full_name: 'Test Admin',
        role: 'hq_admin',
        organization_id: '550e8400-e29b-41d4-a716-446655440000',
        branch_id: '550e8400-e29b-41d4-a716-446655440001',
        status: 'Active',
      });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      return NextResponse.json({ 
        error: 'Failed to create user profile', 
        details: profileError.message 
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
      message: 'Admin user created successfully'
    });

  } catch (error) {
    console.error('Create admin error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
