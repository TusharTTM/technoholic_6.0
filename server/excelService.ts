import ExcelJS from 'exceljs';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { config, CompetitionName } from './config';
import { TeamMemberInput } from './validation';

export interface StoredRegistration {
  registrationId: string;
  registrationDateTime: string;
  userId: string;
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  selectedCompetitions: CompetitionName[];
  participationType: 'Solo' | 'Team' | '';
  projectExpoSlotId: string;
  teamName: string;
  teamLeader: string;
  registrationStatus: string;
  teamMembers: TeamMemberInput[];
}

export interface StoredSubmission {
  submissionId: string;
  submittedAt: string;
  userId: string;
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  event: string;
  participationType: string;
  slotId: string;
  registrationStatus: string;
}

const SHEET_REGISTRATIONS = 'Registrations';
const SHEET_TEAM_MEMBERS = 'Team Members';
const SHEET_PROJECT_EXPO_SLOTS = 'Project Expo Slots';
const SHEET_COMPETITION_SUMMARY = 'Competition Summary';
const SHEET_SUBMISSIONS = 'Submissions';

let excelLock: Promise<void> = Promise.resolve();

function withExcelLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = excelLock.then(fn, fn);
  excelLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F172A' },
  };
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 24;
}

function createRegistrationsSheet(workbook: ExcelJS.Workbook) {
  const regSheet = workbook.addWorksheet(SHEET_REGISTRATIONS);
  regSheet.columns = [
    { header: 'Registration ID', key: 'registrationId', width: 20 },
    { header: 'Registration Date & Time', key: 'registrationDateTime', width: 24 },
    { header: 'User ID', key: 'userId', width: 16 },
    { header: 'Full Name', key: 'fullName', width: 24 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Contact Number', key: 'contactNumber', width: 18 },
    { header: 'College Name', key: 'collegeName', width: 28 },
    { header: 'Selected Competitions', key: 'selectedCompetitions', width: 38 },
    { header: 'Project Expo Participation Type', key: 'participationType', width: 28 },
    { header: 'Project Expo Slot ID', key: 'projectExpoSlotId', width: 20 },
    { header: 'Team Name', key: 'teamName', width: 22 },
    { header: 'Team Leader', key: 'teamLeader', width: 24 },
    { header: 'Registration Status', key: 'registrationStatus', width: 18 },
  ];
  styleHeaderRow(regSheet.getRow(1));
  return regSheet;
}

function createTeamMembersSheet(workbook: ExcelJS.Workbook) {
  const membersSheet = workbook.addWorksheet(SHEET_TEAM_MEMBERS);
  membersSheet.columns = [
    { header: 'Registration ID', key: 'registrationId', width: 20 },
    { header: 'Project Expo Slot ID', key: 'projectExpoSlotId', width: 20 },
    { header: 'Team Name', key: 'teamName', width: 22 },
    { header: 'Team Leader', key: 'teamLeader', width: 24 },
    { header: 'Member Name', key: 'memberName', width: 24 },
    { header: 'Member Email', key: 'memberEmail', width: 28 },
    { header: 'Member Contact Number', key: 'memberContactNumber', width: 22 },
    { header: 'Member College Name', key: 'memberCollegeName', width: 28 },
  ];
  styleHeaderRow(membersSheet.getRow(1));
  return membersSheet;
}

function createProjectExpoSlotsSheet(workbook: ExcelJS.Workbook) {
  const slotsSheet = workbook.addWorksheet(SHEET_PROJECT_EXPO_SLOTS);
  slotsSheet.columns = [
    { header: 'Slot ID', key: 'slotId', width: 14 },
    { header: 'Registration ID', key: 'registrationId', width: 20 },
    { header: 'Team Name', key: 'teamName', width: 22 },
    { header: 'Participation Type', key: 'participationType', width: 18 },
    { header: 'Team Leader / Participant Name', key: 'participantName', width: 30 },
    { header: 'College Name', key: 'collegeName', width: 28 },
    { header: 'Registration Date', key: 'registrationDate', width: 24 },
  ];
  styleHeaderRow(slotsSheet.getRow(1));
  return slotsSheet;
}

function createSubmissionsSheet(workbook: ExcelJS.Workbook) {
  const subSheet = workbook.addWorksheet(SHEET_SUBMISSIONS);
  subSheet.columns = [
    { header: 'Submission ID', key: 'submissionId', width: 20 },
    { header: 'Submitted At', key: 'submittedAt', width: 26 },
    { header: 'User ID', key: 'userId', width: 16 },
    { header: 'Full Name', key: 'fullName', width: 24 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Contact Number', key: 'contactNumber', width: 18 },
    { header: 'College Name', key: 'collegeName', width: 28 },
    { header: 'Event', key: 'event', width: 22 },
    { header: 'Participation Type', key: 'participationType', width: 20 },
    { header: 'Slot ID', key: 'slotId', width: 14 },
    { header: 'Status', key: 'status', width: 14 },
  ];
  styleHeaderRow(subSheet.getRow(1));
  return subSheet;
}

function createSummarySheet(workbook: ExcelJS.Workbook) {
  const summarySheet = workbook.addWorksheet(SHEET_COMPETITION_SUMMARY);
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 36 },
    { header: 'Count', key: 'count', width: 16 },
  ];
  styleHeaderRow(summarySheet.getRow(1));
  summarySheet.addRows([
    { metric: 'Total Project Expo registrations', count: 0 },
    { metric: 'Total Agent Making registrations', count: 0 },
    { metric: 'Total Prompt Engineering registrations', count: 0 },
    { metric: 'Total Reel Making registrations', count: 0 },
    { metric: 'Total participants', count: 0 },
    { metric: 'Total submissions', count: 0 },
    { metric: 'Total Project Expo teams', count: 0 },
    { metric: 'Total Project Expo solo participants', count: 0 },
  ]);
  return summarySheet;
}

// Backfill the Submissions sheet from the Registrations sheet so that
// workbooks created before the Submissions sheet existed stay consistent.
// Adds exactly one row per (registration, event) pair.
function backfillSubmissionsFromRegistrations(workbook: ExcelJS.Workbook): void {
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
  if (!regSheet || !subSheet) return;
  if (subSheet.rowCount > 1) return; // Only backfill an empty Submissions sheet

  regSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const competitions = String(row.getCell(8).value || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const comp of competitions) {
      const isProjectExpo = comp === 'Project Expo';
      const sRow = subSheet.addRow([
        String(row.getCell(1).value || ''),
        String(row.getCell(2).value || ''),
        String(row.getCell(3).value || ''),
        String(row.getCell(4).value || ''),
        String(row.getCell(5).value || ''),
        String(row.getCell(6).value || ''),
        String(row.getCell(7).value || ''),
        comp,
        isProjectExpo ? String(row.getCell(9).value || '') : '',
        isProjectExpo ? String(row.getCell(10).value || '') : '',
        String(row.getCell(13).value || 'Confirmed'),
      ]);
      sRow.getCell(6).numFmt = '@';
      sRow.getCell(10).numFmt = '@';
    }
  });
}

async function loadOrCreateWorkbook(): Promise<ExcelJS.Workbook> {
  await fs.mkdir(path.dirname(config.excelPath), { recursive: true });

  const exists = await fs
    .access(config.excelPath)
    .then(() => true)
    .catch(() => false);

  if (exists) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(config.excelPath);
    // Migration: workbooks created before the Submissions sheet was added
    if (!workbook.getWorksheet(SHEET_SUBMISSIONS)) {
      createSubmissionsSheet(workbook);
      backfillSubmissionsFromRegistrations(workbook);
      await workbook.xlsx.writeFile(config.excelPath);
    }
    return workbook;
  }

  // Fresh workbook with all sheets
  const workbook = new ExcelJS.Workbook();
  createRegistrationsSheet(workbook);
  createTeamMembersSheet(workbook);
  createProjectExpoSlotsSheet(workbook);
  createSummarySheet(workbook);
  createSubmissionsSheet(workbook);
  await workbook.xlsx.writeFile(config.excelPath);
  return workbook;
}

function updateCompetitionSummary(workbook: ExcelJS.Workbook) {
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
  const summarySheet = workbook.getWorksheet(SHEET_COMPETITION_SUMMARY);
  if (!summarySheet) return;

  let projectExpoCount = 0;
  let agentMakingCount = 0;
  let promptEngineeringCount = 0;
  let reelMakingCount = 0;

  // Per-event participation counts, sourced from the Submissions sheet so each
  // account can only ever be counted once per event.
  subSheet?.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const event = String(row.getCell(8).value || '').trim();
    if (event === 'Project Expo') projectExpoCount += 1;
    else if (event === 'Agent Making') agentMakingCount += 1;
    else if (event === 'Prompt Engineering') promptEngineeringCount += 1;
    else if (event === 'Reel Making') reelMakingCount += 1;
  });

  let projectExpoTeams = 0;
  let projectExpoSolo = 0;
  let totalSubmissions = 0;
  const uniqueParticipants = new Set<string>();

  regSheet?.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    totalSubmissions += 1;
    uniqueParticipants.add(String(row.getCell(3).value || '').trim());

    const comps = String(row.getCell(8).value || '');
    const partType = String(row.getCell(9).value || '');
    if (comps.includes('Project Expo')) {
      if (partType === 'Team') projectExpoTeams += 1;
      else if (partType === 'Solo') projectExpoSolo += 1;
    }
  });

  // Overwrite the fixed set of metric rows in place instead of deleting and
  // re-adding them — spliceRows() corrupts row state on workbooks re-read
  // from disk (rows are left as phantoms and never persisted).
  const summaryRows = [
    { metric: 'Total Project Expo registrations', count: projectExpoCount },
    { metric: 'Total Agent Making registrations', count: agentMakingCount },
    { metric: 'Total Prompt Engineering registrations', count: promptEngineeringCount },
    { metric: 'Total Reel Making registrations', count: reelMakingCount },
    { metric: 'Total participants', count: uniqueParticipants.size },
    { metric: 'Total submissions', count: totalSubmissions },
    { metric: 'Total Project Expo teams', count: projectExpoTeams },
    { metric: 'Total Project Expo solo participants', count: projectExpoSolo },
  ];

  summaryRows.forEach((summaryRow, index) => {
    const row = summarySheet.getRow(index + 2);
    row.getCell(1).value = summaryRow.metric;
    row.getCell(2).value = summaryRow.count;
  });

  // Blank any leftover rows beyond the fixed metric set (defensive)
  for (let rowNumber = summaryRows.length + 2; rowNumber <= summarySheet.rowCount; rowNumber++) {
    const row = summarySheet.getRow(rowNumber);
    row.getCell(1).value = null;
    row.getCell(2).value = null;
  }
}

// Returns the set of event names an account has already participated in.
// Sourced from the Submissions sheet (one row per account per event).
function getRegisteredEventsFromWorkbook(
  workbook: ExcelJS.Workbook,
  userId: string
): Set<string> {
  const events = new Set<string>();
  const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);

  if (subSheet) {
    subSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      if (String(row.getCell(3).value || '').trim() !== userId) return;
      const event = String(row.getCell(8).value || '').trim();
      if (event) events.add(event);
    });
    return events;
  }

  // Fallback for workbooks without a Submissions sheet
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  regSheet?.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    if (String(row.getCell(3).value || '').trim() !== userId) return;
    String(row.getCell(8).value || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((comp) => events.add(comp));
  });
  return events;
}

function getNextSlotId(slotsSheet: ExcelJS.Worksheet): string {
  let maxNum = 6000;
  slotsSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const val = String(row.getCell(1).value || '').trim();
    const match = val.match(/^T(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  return `T${maxNum + 1}`;
}

export async function saveRegistrationToExcel(params: {
  userId: string;
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  competitions: CompetitionName[];
  hasProjectExpo: boolean;
  participationType: 'Solo' | 'Team' | '';
  teamName: string;
  teamMembers: TeamMemberInput[];
}): Promise<{
  registration?: StoredRegistration;
  error?: string;
  statusCode?: number;
  events?: string[];
}> {
  return withExcelLock(async () => {
    const workbook = await loadOrCreateWorkbook();
    const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS)!;
    const membersSheet = workbook.getWorksheet(SHEET_TEAM_MEMBERS)!;
    const slotsSheet = workbook.getWorksheet(SHEET_PROJECT_EXPO_SLOTS)!;
    const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS)!;

    // Dedupe defensively — a selected event may appear at most once per submission
    const requestedEventList = [...new Set(params.competitions)];

    // Enforce: one account can participate in each event only once, across all submissions
    const registeredEvents = getRegisteredEventsFromWorkbook(workbook, params.userId);
    const alreadyRegistered = requestedEventList.filter((event) =>
      registeredEvents.has(event)
    );

    if (alreadyRegistered.length > 0) {
      return {
        error: `You have already registered for ${alreadyRegistered.join(', ')}. Each account can participate in each event only once.`,
        statusCode: 409,
        events: alreadyRegistered,
      };
    }

    const registrationId = `REG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const registrationDateTime = new Date().toISOString();
    const projectExpoSlotId = params.hasProjectExpo ? getNextSlotId(slotsSheet) : '';
    const teamLeader =
      params.hasProjectExpo && params.participationType === 'Team' ? params.fullName : '';

    const regRow = regSheet.addRow([
      registrationId,
      registrationDateTime,
      params.userId,
      params.fullName,
      params.email,
      params.contactNumber,
      params.collegeName,
      requestedEventList.join(', '),
      params.hasProjectExpo ? params.participationType : '',
      projectExpoSlotId,
      params.hasProjectExpo && params.participationType === 'Team' ? params.teamName : '',
      teamLeader,
      'Confirmed',
    ]);

    // Store contact number and slot ID as text
    regRow.getCell(6).numFmt = '@';
    regRow.getCell(10).numFmt = '@';

    // One row per selected event in the Submissions sheet
    for (const event of requestedEventList) {
      const isProjectExpo = event === 'Project Expo';
      const sRow = subSheet.addRow([
        registrationId,
        registrationDateTime,
        params.userId,
        params.fullName,
        params.email,
        params.contactNumber,
        params.collegeName,
        event,
        isProjectExpo ? params.participationType : '',
        isProjectExpo ? projectExpoSlotId : '',
        'Confirmed',
      ]);
      sRow.getCell(6).numFmt = '@';
      sRow.getCell(10).numFmt = '@';
    }

    if (params.hasProjectExpo) {
      const slotRow = slotsSheet.addRow([
        projectExpoSlotId,
        registrationId,
        params.participationType === 'Team' ? params.teamName : 'Individual',
        params.participationType,
        params.fullName,
        params.collegeName,
        registrationDateTime,
      ]);
      slotRow.getCell(1).numFmt = '@';

      if (params.participationType === 'Team' && params.teamMembers.length > 0) {
        for (const member of params.teamMembers) {
          const mRow = membersSheet.addRow([
            registrationId,
            projectExpoSlotId,
            params.teamName,
            params.fullName,
            member.fullName,
            member.email,
            member.contactNumber,
            member.collegeName,
          ]);
          mRow.getCell(2).numFmt = '@';
          mRow.getCell(7).numFmt = '@';
        }
      }
    }

    updateCompetitionSummary(workbook);

    await workbook.xlsx.writeFile(config.excelPath);

    return {
      registration: {
        registrationId,
        registrationDateTime,
        userId: params.userId,
        fullName: params.fullName,
        email: params.email,
        contactNumber: params.contactNumber,
        collegeName: params.collegeName,
        selectedCompetitions: requestedEventList,
        participationType: params.hasProjectExpo ? params.participationType : '',
        projectExpoSlotId,
        teamName: params.hasProjectExpo && params.participationType === 'Team' ? params.teamName : '',
        teamLeader,
        registrationStatus: 'Confirmed',
        teamMembers: params.teamMembers,
      },
    };
  });
}

export async function getRegistrationsByUserId(
  userId: string
): Promise<StoredRegistration[]> {
  return withExcelLock(async () => {
    try {
      await fs.access(config.excelPath);
    } catch {
      return [];
    }

    const workbook = await loadOrCreateWorkbook();
    const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
    const membersSheet = workbook.getWorksheet(SHEET_TEAM_MEMBERS);
    if (!regSheet) return [];

    const registrations: StoredRegistration[] = [];

    regSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const rowUserId = String(row.getCell(3).value || '').trim();
      if (rowUserId !== userId) return;

      const compsRaw = String(row.getCell(8).value || '');
      const selectedCompetitions = compsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean) as CompetitionName[];

      registrations.push({
        registrationId: String(row.getCell(1).value || ''),
        registrationDateTime: String(row.getCell(2).value || ''),
        userId: rowUserId,
        fullName: String(row.getCell(4).value || ''),
        email: String(row.getCell(5).value || ''),
        contactNumber: String(row.getCell(6).value || ''),
        collegeName: String(row.getCell(7).value || ''),
        selectedCompetitions,
        participationType: (String(row.getCell(9).value || '') as 'Solo' | 'Team' | ''),
        projectExpoSlotId: String(row.getCell(10).value || ''),
        teamName: String(row.getCell(11).value || ''),
        teamLeader: String(row.getCell(12).value || ''),
        registrationStatus: String(row.getCell(13).value || 'Confirmed'),
        teamMembers: [],
      });
    });

    if (membersSheet && registrations.length > 0) {
      const byId = new Map(registrations.map((r) => [r.registrationId, r]));
      membersSheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const regId = String(row.getCell(1).value || '').trim();
        const registration = byId.get(regId);
        if (!registration) return;
        registration.teamMembers.push({
          fullName: String(row.getCell(5).value || ''),
          email: String(row.getCell(6).value || ''),
          contactNumber: String(row.getCell(7).value || ''),
          collegeName: String(row.getCell(8).value || ''),
        });
      });
    }

    return registrations;
  });
}

export async function getAllSubmissions(): Promise<StoredSubmission[]> {
  return withExcelLock(async () => {
    try {
      await fs.access(config.excelPath);
    } catch {
      return [];
    }

    const workbook = await loadOrCreateWorkbook();
    const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
    if (!subSheet) return [];

    const submissions: StoredSubmission[] = [];
    subSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      submissions.push({
        submissionId: String(row.getCell(1).value || ''),
        submittedAt: String(row.getCell(2).value || ''),
        userId: String(row.getCell(3).value || '').trim(),
        fullName: String(row.getCell(4).value || ''),
        email: String(row.getCell(5).value || ''),
        contactNumber: String(row.getCell(6).value || ''),
        collegeName: String(row.getCell(7).value || ''),
        event: String(row.getCell(8).value || '').trim(),
        participationType: String(row.getCell(9).value || ''),
        slotId: String(row.getCell(10).value || ''),
        registrationStatus: String(row.getCell(11).value || 'Confirmed'),
      });
    });
    return submissions;
  });
}
