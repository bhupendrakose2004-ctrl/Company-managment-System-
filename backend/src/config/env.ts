import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8080),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@localhost:5432/nexus_ems?schema=public'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev-jwt-secret-change-in-production-32chars'),
  JWT_EXPIRES_IN: z.string().default('12h'),
  QR_HMAC_SECRET: z
    .string()
    .min(16, 'QR_HMAC_SECRET must be at least 16 characters')
    .default('dev-qr-hmac-secret-change-in-production-32chars'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  COMPANY_NAME: z.string().default('Jay Kishan Technology Private Limited'),
  COMPANY_UNIT_NAME: z.string().default('Jay Kishan Technology'),
  COMPANY_ADDRESS: z
    .string()
    .default(
      '10, 08, Sasundra, Block Amla, Bank of Maharashtra Road, Betul, Bhopal - 460557, Madhya Pradesh'
    ),
  COMPANY_PHONE: z.string().default('+91 96691 15169'),
  COMPANY_EMAIL: z.string().default('tusharbarskar8@gmail.com'),
  COMPANY_CIN: z.string().default('U46201MP2026PTC087216'),
  COMPANY_PAN: z.string().default('AAHCJ6289L'),
  COMPANY_TAN: z.string().default('BPLJ06732F'),
  COMPANY_DPIIT_NO: z.string().default('DIPP291555'),
  COMPANY_DPIIT_VALID_UPTO: z.string().default('24-09-2036'),
  COMPANY_INCORPORATION_DATE: z.string().default('25-09-2026'),
  COMPANY_UDYAM_TYPE: z
    .string()
    .default('Micro Enterprise (Services) · Udyam Reg: 12-05-2026'),
  COMPANY_INDUSTRY: z
    .string()
    .default('Agriculture & Agri-Tech | IT & Computer Services (NIC 62099, 74909)'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
