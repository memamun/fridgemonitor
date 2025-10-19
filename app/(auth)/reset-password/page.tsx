'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Thermometer } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isTokenValid, setIsTokenValid] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = getSupabaseClient();
  const toast = useToast();

  const code = searchParams.get('code');

  useEffect(() => {
    if (!code) {
      setError('Invalid or missing reset code');
      return;
    }

    // Check if we have a valid session (user should be authenticated after clicking reset link)
    const checkSession = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Session check error:', error);
        setError('Failed to verify reset session. Please request a new password reset.');
        return;
      }

      if (session) {
        console.log('Reset session is valid');
        // Clear any existing error since we have a valid session
        setError('');
        setIsTokenValid(true);
      } else {
        // Try to verify the OTP token if no session exists
        try {
          const { data, error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: code,
            type: 'recovery'
          });

          if (verifyError) {
            console.error('Token verification error:', verifyError);
            setError('Invalid or expired reset link. Please request a new password reset.');
            setIsTokenValid(false);
            return;
          }

          console.log('Reset token verified successfully');
          setError('');
          setIsTokenValid(true);
        } catch (err) {
          console.error('Token verification failed:', err);
          setError('Failed to verify reset link. Please try again.');
          setIsTokenValid(false);
        }
      }
    };

    checkSession();
  }, [code, supabase.auth]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      // Update the password - the session should already be established from the useEffect
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess(true);
      toast.success('Password updated successfully!');
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);

    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <div className="bg-card rounded-lg shadow-xl p-6 md:p-8 w-full max-w-md text-center">
          <div className="bg-green-500 rounded-full p-3 md:p-4 mb-4 mx-auto w-fit">
            <svg className="w-7 h-7 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground mb-2">Password Updated!</h1>
          <p className="text-muted-foreground mb-4">Your password has been successfully updated.</p>
          <p className="text-sm text-muted-foreground">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl p-6 md:p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-6 md:mb-8">
          <div className="bg-blue-500 rounded-full p-3 md:p-4 mb-4">
            <Thermometer className="w-7 h-7 md:w-8 md:h-8 text-white" />
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">Reset Password</h1>
          <p className="text-sm md:text-base text-muted-foreground text-center mt-2">
            Enter your new password below
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 rounded-md">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
              New Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Enter new password"
              required
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-2">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Confirm new password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || !isTokenValid}
            className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => router.push('/login')}
            className="text-sm text-muted-foreground hover:text-foreground transition"
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}
