import { z } from 'zod';

const envSchema = z.object({
  DATA_SOURCE: z.enum(['csv', 'postgres']).default('csv'),
  CSV_DATA_DIR: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  ADMIN_PASSWORD: z.string().default('lub-admin-dev'),
  SESSION_SECRET: z
    .string()
    .default('lub-scouting-dev-session-secret-change-in-prod-2026'),
  FIBA_COMPETITION_ID: z.string().default('48785'),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (parsed.success) {
    cachedEnv = parsed.data;
    return cachedEnv;
  }
  return {
    DATA_SOURCE: 'csv',
    CSV_DATA_DIR: process.env.CSV_DATA_DIR,
    DATABASE_URL: process.env.DATABASE_URL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'lub-admin-dev',
    SESSION_SECRET:
      process.env.SESSION_SECRET ||
      'lub-scouting-dev-session-secret-change-in-prod-2026',
    FIBA_COMPETITION_ID: process.env.FIBA_COMPETITION_ID || '48785',
  };
}
