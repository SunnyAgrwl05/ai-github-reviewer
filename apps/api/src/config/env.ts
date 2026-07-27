import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface EnvConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  clientUrl: string;
  apiUrl: string;
  mongodbUri: string;
  github: {
    clientId: string;
    clientSecret: string;
    callbackUrl: string;
  };
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessExpiresIn: string;
    refreshExpiresIn: string;
  };
  gemini: {
    apiKeys: string[];
    model: string;
  };
  cookieSecret: string;
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function parseGeminiKeys(): string[] {
  const raw = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY;
  if (!raw || raw.trim() === '') {
    throw new Error('Set either GEMINI_API_KEYS (comma-separated) or GEMINI_API_KEY');
  }
  return raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

function loadEnv(): EnvConfig {
  return {
    nodeEnv: (process.env.NODE_ENV as EnvConfig['nodeEnv']) || 'development',
    port: Number(process.env.PORT) || 5000,
    clientUrl: requireEnv('CLIENT_URL'),
    apiUrl: requireEnv('API_URL'),
    mongodbUri: requireEnv('MONGODB_URI'),
    github: {
      clientId: requireEnv('GITHUB_CLIENT_ID'),
      clientSecret: requireEnv('GITHUB_CLIENT_SECRET'),
      callbackUrl: requireEnv('GITHUB_CALLBACK_URL'),
    },
    jwt: {
      accessSecret: requireEnv('JWT_ACCESS_SECRET'),
      refreshSecret: requireEnv('JWT_REFRESH_SECRET'),

      // ✅ Fixed typo here
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',

      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },
    gemini: {
      apiKeys: parseGeminiKeys(),
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
    },
    cookieSecret: requireEnv('COOKIE_SECRET'),
    rateLimit: {
      windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
      maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    },
  };
}

export const env = loadEnv();