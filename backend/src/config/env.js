const { z } = require('zod');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).optional().default('development'),
  PORT: z.coerce.number().int().positive().optional().default(4000),

  MONGO_URI: z.string().min(1),
  JWT_SECRET: z.string().min(16),

  CORS_ORIGIN: z.string().optional(),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().optional().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().optional().default(100),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().optional().default('gpt-4o-mini'),
});

const env = envSchema.safeParse(process.env);
if (!env.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', env.error.flatten());
  throw new Error('Missing or invalid environment variables');
}

module.exports = { env: env.data };

