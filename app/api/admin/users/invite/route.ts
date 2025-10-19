import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ROLES } from '@/lib/utils/roles';
import { sendInvitationEmail } from '@/lib/invitations/helpers';

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();
    
    // Check authentication
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is HQ Admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role, organization_id')
      .eq('id', session.user.id)
      .single();

    if (!profile || profile.role !== ROLES.HQ_ADMIN) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { email, role, branch_id, custom_message, expires_in_days = 7 } = body;

    // Validate required fields
    if (!email || !role || !branch_id) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate role
    if (!Object.values(ROLES).includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    // Check if invitation already exists and is pending
    const { data: existingInvitation } = await supabase
      .from('user_invitations')
      .select('id, status')
      .eq('email', email)
      .eq('status', 'pending')
      .single();

    if (existingInvitation) {
      return NextResponse.json({ error: 'Invitation already sent' }, { status: 409 });
    }

    // Generate invitation token
    const token = generateInvitationToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expires_in_days);

    // Create invitation record
    const { data: invitation, error: inviteError } = await supabase
      .from('user_invitations')
      .insert({
        email,
        role,
        branch_id,
        organization_id: profile.organization_id,
        token,
        invited_by: session.user.id,
        expires_at: expiresAt.toISOString(),
        status: 'pending',
      })
      .select()
      .single();

    if (inviteError) {
      console.error('Invitation error:', inviteError);
      return NextResponse.json({ error: 'Failed to create invitation' }, { status: 500 });
    }

    // Send invitation email
    try {
      await sendInvitationEmail({
        email,
        token,
        role,
        invitedBy: session.user.email || 'Admin',
        customMessage: custom_message,
        expiresInDays: expires_in_days,
      });
    } catch (emailError) {
      console.error('Email error:', emailError);
      // Don't fail the request if email fails, just log it
    }

    // Log the action
    await supabase
      .from('audit_logs')
      .insert({
        user_id: session.user.id,
        action: 'user_invited',
        resource_type: 'user_invitation',
        resource_id: invitation.id,
        details: {
          email,
          role,
          branch_id,
        },
      });

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        email,
        role,
        expires_at: invitation.expires_at,
      },
    });

  } catch (error) {
    console.error('Error creating invitation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function generateInvitationToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
