import { getSupabaseClient } from '@/lib/supabase/client';
import { formatRole } from '@/lib/utils/roles';

export interface InvitationEmailData {
  email: string;
  token: string;
  role: string;
  invitedBy: string;
  customMessage?: string;
  expiresInDays: number;
}

export async function sendInvitationEmail(data: InvitationEmailData) {
  const { email, token, role, invitedBy, customMessage, expiresInDays } = data;
  
  const signupUrl = `${process.env.NEXT_PUBLIC_APP_URL}/accept-invitation?token=${token}`;
  
  const emailContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">You're invited to join Fridge Monitor</h2>
      
      <p>Hello,</p>
      
      <p>${invitedBy} has invited you to join the Fridge Monitor system as a <strong>${formatRole(role)}</strong>.</p>
      
      ${customMessage ? `<p><em>"${customMessage}"</em></p>` : ''}
      
      <p>Click the button below to accept the invitation and create your account:</p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="${signupUrl}" 
           style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Accept Invitation
        </a>
      </div>
      
      <p>Or copy and paste this link into your browser:</p>
      <p style="word-break: break-all; color: #666;">${signupUrl}</p>
      
      <p><strong>Important:</strong> This invitation will expire in ${expiresInDays} days.</p>
      
      <p>If you didn't expect this invitation, you can safely ignore this email.</p>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      <p style="color: #666; font-size: 12px;">
        This is an automated message from Fridge Monitor. Please do not reply to this email.
      </p>
    </div>
  `;

  // For now, we'll use a simple fetch to send the email
  // In production, you'd integrate with your email service (Resend, SendGrid, etc.)
  try {
    const response = await fetch('/api/notifications/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'email',
        recipient: email,
        subject: 'Invitation to join Fridge Monitor',
        body: emailContent,
        metadata: {
          invitation: true,
          role,
          invitedBy,
        },
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send invitation email');
    }

    return { success: true };
  } catch (error) {
    console.error('Error sending invitation email:', error);
    throw error;
  }
}

export async function validateInvitationToken(token: string) {
  const supabase = getSupabaseClient();
  
  const { data: invitation, error } = await supabase
    .from('user_invitations')
    .select('*')
    .eq('token', token)
    .eq('status', 'pending')
    .single();

  if (error || !invitation) {
    return { valid: false, error: 'Invalid or expired invitation' };
  }

  // Check if invitation has expired
  const now = new Date();
  const expiresAt = new Date(invitation.expires_at);
  
  if (now > expiresAt) {
    return { valid: false, error: 'Invitation has expired' };
  }

  return { valid: true, invitation };
}

export async function acceptInvitation(token: string, userData: {
  full_name: string;
  password: string;
}) {
  const supabase = getSupabaseClient();
  
  // Validate token
  const validation = await validateInvitationToken(token);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const invitation = validation.invitation!;

  // Create user account
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: invitation.email,
    password: userData.password,
    options: {
      data: {
        full_name: userData.full_name,
      },
    },
  });

  if (authError || !authData.user) {
    throw new Error('Failed to create user account');
  }

  // Create user profile
  const { error: profileError } = await supabase
    .from('user_profiles')
    .insert({
      id: authData.user.id,
      email: invitation.email,
      full_name: userData.full_name,
      role: invitation.role,
      branch_id: invitation.branch_id,
      organization_id: invitation.organization_id,
      status: 'Active',
    });

  if (profileError) {
    console.error('Profile error:', profileError);
    throw new Error('Failed to create user profile');
  }

  // Mark invitation as accepted
  await supabase
    .from('user_invitations')
    .update({
      status: 'accepted',
      accepted_at: new Date().toISOString(),
    })
    .eq('id', invitation.id);

  // Log the action
  await supabase
    .from('audit_logs')
    .insert({
      user_id: authData.user.id,
      action: 'invitation_accepted',
      resource_type: 'user_invitation',
      resource_id: invitation.id,
      details: {
        email: invitation.email,
        role: invitation.role,
        branch_id: invitation.branch_id,
      },
    });

  return { success: true, user: authData.user };
}
