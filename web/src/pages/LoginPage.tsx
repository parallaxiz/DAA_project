import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, Sparkles, Shield, User, Car } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { useAuth } from '../context/AuthContext.js';
import { isSupabaseConfigured } from '../lib/supabase.js';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle, signInAsDemo } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);
      await signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Google authentication failed');
      setLoading(false);
    }
  };

  const handleDemoSignIn = (role: 'admin' | 'driver' | 'rider') => {
    signInAsDemo(role);
    navigate('/dashboard');
  };

  return (
    <>
      <SEO
        title="Sign In | CampusConnect"
        description="Sign in to CampusConnect with your university Google account or demo credentials to find carpools and synchronize schedules at VIT Pune."
        canonicalPath="/login"
      />

      <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-brand-card p-8 rounded-2xl border border-brand-border shadow-xl">
          <div className="text-center mb-8">
            <div className="inline-flex p-3 rounded-2xl bg-brand-primary/20 text-brand-primary mb-3">
              <img src="/logo.svg" alt="CampusConnect Logo" className="w-10 h-10" />
            </div>
            <h1 className="text-2xl font-extrabold text-brand-text">Sign In to CampusConnect</h1>
            <p className="text-xs text-brand-text-muted mt-2">
              University transit &amp; rideshare synchronization portal for VIT Pune.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3 bg-brand-danger/10 border border-brand-danger/30 rounded-xl text-brand-danger text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Primary Google OAuth Button */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center space-x-3 px-4 py-3 rounded-xl border border-brand-border bg-brand-card hover:bg-brand-surface/50 text-brand-text font-bold shadow-sm transition-all min-h-[48px] focus:ring-2 focus:ring-brand-primary"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{loading ? 'Connecting...' : 'Continue with Google'}</span>
          </button>

          {!isSupabaseConfigured && (
            <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-lg mt-3 text-center border border-amber-200 dark:border-amber-900">
              Note: Supabase API keys not detected in local .env. Use the instant Demo options below to test the entire application.
            </p>
          )}

          {/* Quick Demo Credentials */}
          <div className="mt-8 pt-6 border-t border-brand-border">
            <span className="block text-center text-xs font-bold uppercase tracking-wider text-brand-text-muted mb-3">
              Fast Demo Profiles (Instant Access)
            </span>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => handleDemoSignIn('admin')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-surface/50 hover:bg-brand-surface text-brand-text text-xs font-semibold transition-colors min-h-[44px]"
              >
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-brand-danger" />
                  <span>Ved (Project Lead &bull; Admin)</span>
                </div>
                <span className="text-[10px] bg-brand-danger text-white px-1.5 py-0.5 rounded">
                  Admin
                </span>
              </button>

              <button
                onClick={() => handleDemoSignIn('driver')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-surface/50 hover:bg-brand-surface text-brand-text text-xs font-semibold transition-colors min-h-[44px]"
              >
                <div className="flex items-center space-x-2">
                  <Car className="w-4 h-4 text-brand-primary" />
                  <span>Kothrud Driver (Swift VXI)</span>
                </div>
                <span className="text-[10px] bg-brand-primary text-brand-text px-1.5 py-0.5 rounded">
                  Driver
                </span>
              </button>

              <button
                onClick={() => handleDemoSignIn('rider')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-surface/50 hover:bg-brand-surface text-brand-text text-xs font-semibold transition-colors min-h-[44px]"
              >
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4 text-brand-text-muted" />
                  <span>Kondhwa Student (Peer Rider)</span>
                </div>
                <span className="text-[10px] bg-gray-200 dark:bg-gray-700 text-brand-text px-1.5 py-0.5 rounded">
                  Rider
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LoginPage;

