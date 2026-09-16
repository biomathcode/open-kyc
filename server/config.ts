import 'dotenv/config'
import { z } from 'zod'
export const config = z
  .object({
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    APP_URL: z.string().url().default('http://localhost:3000'),
    PORT: z.coerce.number().default(3001),
    STORAGE_PATH: z.string().default('./data/uploads'),
    NODE_ENV: z.string().default('development'),
  })
  .parse(process.env)
