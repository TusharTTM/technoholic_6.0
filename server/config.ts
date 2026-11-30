import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 3001,
  jwtSecret: process.env.JWT_SECRET || 'technoholic-6-0-dev-secret-key',
  organizerKey: process.env.ORGANIZER_KEY || 'technoholic-admin-2026',
  maxTeamSize: Math.max(2, Number(process.env.MAX_TEAM_SIZE) || 4),
  dataDir: path.resolve(process.cwd(), 'data'),
  excelPath: path.resolve(process.cwd(), 'data', 'technoholic_registrations.xlsx'),
  usersPath: path.resolve(process.cwd(), 'data', 'users.json'),
  graph: {
    tenantId: process.env.AZURE_TENANT_ID || '',
    clientId: process.env.AZURE_CLIENT_ID || '',
    clientSecret: process.env.AZURE_CLIENT_SECRET || '',
    driveId: process.env.EXCEL_DRIVE_ID || '',
    itemId: process.env.EXCEL_ITEM_ID || '',
  },
};

export const COMPETITIONS = [
  'Project Expo',
  'Agent Making',
  'Prompt Engineering',
  'Reel Making',
] as const;

export type CompetitionName = (typeof COMPETITIONS)[number];
