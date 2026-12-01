import { Request, Response, NextFunction } from 'express';
import getSupabaseAdmin from '../services/supabase.js';
import { Profile } from '@campusconnect/shared';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    profile?: Profile;
    isAdmin?: boolean;
    isDriver?: boolean;
  };
}

/**
 * Verifies Supabase Bearer JWT token against Supabase Auth service
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized: Missing or malformed authorization header',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  // Development / Demo bypass token for local inspection if keys are not yet configured
  if (
    process.env.NODE_ENV !== 'production' &&
    (token === 'demo-admin-token' || token === 'demo-driver-token' || token === 'demo-rider-token')
  ) {
    const isAdm = token === 'demo-admin-token';
    const isDrv = token === 'demo-admin-token' || token === 'demo-driver-token';
    req.user = {
      id: isAdm
        ? '00000000-0000-0000-0000-000000000001'
        : isDrv
        ? '00000000-0000-0000-0000-000000000008'
        : '00000000-0000-0000-0000-000000000009',
      email: isAdm
        ? 'ved.m136@gmail.com'
        : isDrv
        ? 'kothrud.driver@campusconnect.vit.edu'
        : 'kondhwa.rider@campusconnect.vit.edu',
      isAdmin: isAdm,
      isDriver: isDrv,
    };
    return next();
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      res.status(401).json({
        error: 'Unauthorized: Invalid or expired authentication token',
        details: error?.message,
      });
      return;
    }

    const userId = data.user.id;
    const email = data.user.email || '';

    // Fetch user profile from database to determine role permissions
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    const isAdmin = profile?.is_admin === true || email === 'ved.m136@gmail.com';
    const isDriver = profile?.is_driver === true;

    req.user = {
      id: userId,
      email,
      profile: profile || undefined,
      isAdmin,
      isDriver,
    };

    next();
  } catch (err: any) {
    console.error('Auth verification error:', err);
    res.status(401).json({ error: 'Authentication verification failed' });
  }
}

/**
 * Restricts route to verified Drivers
 */
export function requireDriver(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized: Sign in required' });
    return;
  }
  if (!req.user.isDriver && !req.user.isAdmin) {
    res.status(403).json({
      error: 'Forbidden: Driver privileges required to perform this action',
    });
    return;
  }
  next();
}

/**
 * Restricts route to Administrators (e.g. Demo GPS injection, analytics inspection)
 */
export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized: Sign in required' });
    return;
  }
  if (!req.user.isAdmin) {
    res.status(403).json({
      error: 'Forbidden: Administrator privileges required',
    });
    return;
  }
  next();
}

