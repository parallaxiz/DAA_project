import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        setError(error.message);
        return;
      }
      if (session) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    });
  }, [navigate]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
      {error ? (
        <div className="p-4 bg-brand-danger/10 border border-brand-danger rounded-xl text-brand-danger text-sm max-w-md text-center">
          <p className="font-bold">Authentication Failed</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-brand-text">Completing authentication...</p>
        </div>
      )}
    </div>
  );
};

export default AuthCallbackPage;

