import crypto from 'crypto';
import getSupabaseAdmin from './supabase.js';

export function hashIp(ip: string): string {
  const salt = 'campusconnect-spam-salt-2026';
  return crypto.createHash('sha256').update(`${ip}-${salt}`).digest('hex').substring(0, 32);
}

export interface RateLimitCheckResult {
  allowed: boolean;
  count: number;
  remaining: number;
}

/**
 * Postgres-backed sliding-window rate limiter
 * Allows max 5 submissions per 10-minute window per IP hash
 */
export async function checkRateLimit(
  ipHash: string,
  limit: number = 5,
  windowSeconds: number = 600
): Promise<RateLimitCheckResult> {
  const supabase = getSupabaseAdmin();
  const now = new Date();
  const windowThreshold = new Date(now.getTime() - windowSeconds * 1000).toISOString();

  try {
    // 1. Fetch current counter
    const { data: existing, error } = await supabase
      .from('rate_limits')
      .select('*')
      .eq('key', ipHash)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      // In case table or connection is in mock mode, allow gracefully
      return { allowed: true, count: 1, remaining: limit - 1 };
    }

    if (!existing || new Date(existing.window_start).toISOString() < windowThreshold) {
      // Start new window
      await supabase
        .from('rate_limits')
        .upsert({
          key: ipHash,
          window_start: now.toISOString(),
          count: 1,
        });
      return { allowed: true, count: 1, remaining: limit - 1 };
    }

    if (existing.count >= limit) {
      return { allowed: false, count: existing.count, remaining: 0 };
    }

    // Increment count
    const updatedCount = existing.count + 1;
    await supabase
      .from('rate_limits')
      .update({ count: updatedCount })
      .eq('key', ipHash);

    return {
      allowed: true,
      count: updatedCount,
      remaining: Math.max(0, limit - updatedCount),
    };
  } catch (err) {
    console.warn('Rate limiter fallback allowed:', err);
    return { allowed: true, count: 1, remaining: limit - 1 };
  }
}

