import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config, COMPETITIONS } from './config';
import {
  authenticateUser,
  AuthenticatedRequest,
  createUser,
  requireAuth,
  signAuthToken,
} from './auth';
import {
  validateEmail,
  validateFullName,
  validateRegistrationInput,
} from './validation';
import {
  getAllSubmissions,
  getRegistrationsByUserId,
  saveRegistrationToExcel,
} from './excelService';
import { applySecurityHeaders, isValidOrganizerKey } from './security';
import ExcelJS from 'exceljs';

const app = express();

app.disable('x-powered-by');
app.use(applySecurityHeaders);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', event: 'Technoholic 6.0' });
});

app.get('/api/config', (_req, res) => {
  res.json({
    maxTeamSize: config.maxTeamSize,
    competitions: COMPETITIONS,
  });
});

app.post('/api/auth/signup', async (req, res) => {
  const { fullName, email, password } = req.body || {};

  const nameErr = validateFullName(fullName);
  if (nameErr) {
    res.status(400).json({ error: nameErr, field: 'fullName' });
    return;
  }

  const emailErr = validateEmail(email);
  if (emailErr) {
    res.status(400).json({ error: emailErr, field: 'email' });
    return;
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    res
      .status(400)
      .json({ error: 'Password must be at least 6 characters.', field: 'password' });
    return;
  }

  const result = await createUser(fullName, email, password);
  if (result.error || !result.user) {
    res.status(409).json({ error: result.error || 'Could not create account.' });
    return;
  }

  const token = signAuthToken({
    userId: result.user.id,
    email: result.user.email,
    fullName: result.user.fullName,
  });

  res.cookie('technoholic_token', token, COOKIE_OPTIONS);
  res.status(201).json({ user: result.user });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const result = await authenticateUser(email, password);
  if (result.error || !result.user) {
    res.status(401).json({ error: result.error || 'Invalid credentials.' });
    return;
  }

  const token = signAuthToken({
    userId: result.user.id,
    email: result.user.email,
    fullName: result.user.fullName,
  });

  res.cookie('technoholic_token', token, COOKIE_OPTIONS);
  res.json({ user: result.user });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('technoholic_token', COOKIE_OPTIONS);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

app.get(
  '/api/registrations/me',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const registrations = await getRegistrationsByUserId(req.user!.userId);
      const registeredEvents = [
        ...new Set(registrations.flatMap((registration) => registration.selectedCompetitions)),
      ];
      res.json({
        registrations,
        registeredEvents,
        registration: registrations[registrations.length - 1] ?? null,
      });
    } catch (err) {
      console.error('Failed to fetch registrations:', err);
      res.status(500).json({ error: 'Failed to retrieve your registrations. Please try again.' });
    }
  }
);

app.post(
  '/api/registrations',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const validation = validateRegistrationInput(req.body || {});
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({
        error: 'Validation failed. Please check the highlighted fields.',
        errors: validation.errors,
      });
      return;
    }

    try {
      const result = await saveRegistrationToExcel({
        userId: req.user!.userId,
        ...validation.sanitized,
      });

      if (result.error || !result.registration) {
        res.status(result.statusCode || 500).json({
          error: result.error || 'Failed to save your registration. Please try again.',
          events: result.events,
        });
        return;
      }

      res.status(201).json({ registration: result.registration });
    } catch (err) {
      console.error('Registration save error:', err);
      res.status(500).json({
        error:
          'Failed to save your registration. Please try again.',
      });
    }
  }
);

app.get('/api/organizer/data', async (req, res) => {
  if (!isValidOrganizerKey(req.headers['x-organizer-key'])) {
    res.status(403).json({ error: 'Invalid organizer key.' });
    return;
  }
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(config.excelPath);
    const regSheet = workbook.getWorksheet('Registrations');
    const summarySheet = workbook.getWorksheet('Competition Summary');

    const registrations: Record<string, string>[] = [];
    regSheet?.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      registrations.push({
        registrationId: String(row.getCell(1).value || ''),
        registrationDateTime: String(row.getCell(2).value || ''),
        userId: String(row.getCell(3).value || ''),
        fullName: String(row.getCell(4).value || ''),
        email: String(row.getCell(5).value || ''),
        contactNumber: String(row.getCell(6).value || ''),
        collegeName: String(row.getCell(7).value || ''),
        selectedCompetitions: String(row.getCell(8).value || ''),
        participationType: String(row.getCell(9).value || ''),
        projectExpoSlotId: String(row.getCell(10).value || ''),
        teamName: String(row.getCell(11).value || ''),
        teamLeader: String(row.getCell(12).value || ''),
        registrationStatus: String(row.getCell(13).value || ''),
      });
    });

    const summary: { metric: string; count: number }[] = [];
    summarySheet?.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      summary.push({
        metric: String(row.getCell(1).value || ''),
        count: Number(row.getCell(2).value || 0),
      });
    });

    const submissions = await getAllSubmissions();
    res.json({ registrations, summary, submissions });
  } catch {
    res.json({ registrations: [], summary: [], submissions: [] });
  }
});

app.get('/api/organizer/workbook', async (req, res) => {
  if (!isValidOrganizerKey(req.headers['x-organizer-key'])) {
    res.status(403).json({ error: 'Unauthorized. Valid organizer key required.' });
    return;
  }
  try {
    res.download(config.excelPath, 'technoholic_registrations.xlsx');
  } catch {
    res.status(404).json({ error: 'Workbook not yet created.' });
  }
});

if (!process.env.VERCEL) {
  if (config.jwtSecret === 'technoholic-6-0-dev-secret-key') {
    console.warn('[security] WARNING: JWT_SECRET is not set — using the built-in development secret. Set JWT_SECRET before deploying.');
  }
  if (!process.env.ORGANIZER_KEY) {
    console.warn('[security] WARNING: ORGANIZER_KEY is not set — using the built-in development organizer key. Set ORGANIZER_KEY before deploying.');
  }
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`Technoholic 6.0 API server listening on http://0.0.0.0:${config.port}`);
  });
}

export default app;
