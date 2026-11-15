import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';

// Load .env searching multiple potential working directories (root, server, parent)
const candidateEnvPaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
  path.resolve(process.cwd(), '../../.env'),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3001'),
  SITE_URL: z.string().default('http://localhost:5173'),
  SUPABASE_URL: z.string().url().default('https://jggysepzabjjcehqkwho.supabase.co'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).default('placeholder-service-role-key-set-in-env'),
  VITE_SUPABASE_ANON_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  ADMIN_EMAIL: z.string().email().default('ved.m136@gmail.com'),
  CRON_SECRET: z.string().default('dev-cron-secret-12345'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Environment validation failed:', parsed.error.format());
  // In development, log warning rather than halting so offline test mode functions
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Fatal: Invalid production environment configuration.');
  }
}

export const env = parsed.success
  ? parsed.data
  : {
      NODE_ENV: (process.env.NODE_ENV as any) || 'development',
      PORT: process.env.PORT || '3001',
      SITE_URL: process.env.SITE_URL || 'http://localhost:5173',
      SUPABASE_URL: process.env.SUPABASE_URL || 'https://jggysepzabjjcehqkwho.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-role-key-set-in-env',
      VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY || '',
      RESEND_API_KEY: process.env.RESEND_API_KEY || '',
      ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'ved.m136@gmail.com',
      CRON_SECRET: process.env.CRON_SECRET || 'dev-cron-secret-12345',
    };

export default env;

