import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'detective-hackathon-dev-secret-2026',
  corsOrigin: process.env.CORS_ORIGIN || (process.env.VERCEL ? '*' : 'http://localhost:5173'),
  sqliteDbPath:
    process.env.SQLITE_DB_PATH ||
    (process.env.VERCEL ? '/tmp/detective.db' : path.resolve(__dirname, '../../data/detective.db')),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'Lost & Found Detective <noreply@campus-detective.edu>',
  weights: {
    image: Number(process.env.WEIGHT_IMAGE || 35),
    description: Number(process.env.WEIGHT_DESCRIPTION || 25),
    attributes: Number(process.env.WEIGHT_ATTRIBUTES || 20),
    location: Number(process.env.WEIGHT_LOCATION || 10),
    time: Number(process.env.WEIGHT_TIME || 10),
  },
};

export function hasLiveVisionAI(): boolean {
  return Boolean(env.geminiApiKey || env.openaiApiKey);
}

export function getActiveAIMode(): string {
  if (env.geminiApiKey) return `gemini:${env.geminiModel}`;
  if (env.openaiApiKey) return `openai:${env.openaiModel}`;
  return 'local-heuristic';
}
