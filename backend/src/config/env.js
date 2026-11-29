import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  CLIENT_ORIGIN: z.string().url(),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Tokens
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(15),
  REFRESH_COOKIE_NAME: z.string().default('ny_rt'),
  COOKIE_SECURE: z
    .string()
    .transform((val) => val === 'true')
    .or(z.boolean())
    .default(false),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),

  // Forgot password OTP
  OTP_HMAC_SECRET: z.string().min(32, 'OTP_HMAC_SECRET must be at least 32 characters long'),
  OTP_TTL_MINUTES: z.coerce.number().int().positive().default(5),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),
  OTP_MAX_PER_HOUR: z.coerce.number().int().positive().default(5),

  // SMS
  SMS_MODE: z.enum(['console', 'live']).default('console'),
  ONECODESOFT_API_URL: z.string().optional().or(z.literal('')),
  ONECODESOFT_API_KEY: z.string().optional().or(z.literal('')),
  ONECODESOFT_SENDER_ID: z.string().optional().or(z.literal('')),

  // Supabase Storage (NID documents)
  SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid URL'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  SUPABASE_NID_BUCKET: z.string().default('mechanics_nid'),

  // NID
  NID_STORAGE_DIR: z.string().default('./storage/nid'),
  NID_ENCRYPTION_KEY: z.string().refine(
    (val) => {
      try {
        return Buffer.from(val, 'base64').length === 32;
      } catch {
        return false;
      }
    },
    { message: 'NID_ENCRYPTION_KEY must be a valid base64-encoded 32-byte key' }
  ),
  NID_MAX_FILE_MB: z.coerce.number().int().positive().default(5),

  // Matching / dispatch
  SEARCH_RADIUS_KM: z.coerce.number().positive().default(5),
  DISPATCH_TIMEOUT_SECONDS: z.coerce.number().int().positive().default(90),
  REQUEST_MAX_LIFETIME_MINUTES: z.coerce.number().int().positive().default(10),

  // Admin seed
  ADMIN_SEED_NAME: z.string().default('Admin'),
  ADMIN_SEED_PHONE: z.string().regex(/^01[3-9]\d{8}$/, 'ADMIN_SEED_PHONE must be a valid Bangladeshi 11-digit phone number (e.g. 017XXXXXXXX)'),
  ADMIN_SEED_PASSWORD: z.string().min(8, 'ADMIN_SEED_PASSWORD must be at least 8 characters long'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Environment configuration error:');
  parsed.error.errors.forEach((err) => {
    console.error(`   - ${err.path.join('.')}: ${err.message}`);
  });
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
export default env;
