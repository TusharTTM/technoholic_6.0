import ExcelJS from 'exceljs';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { config, CompetitionName } from './config.ts';
import { TeamMemberInput } from './validation.ts';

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

const SHEET_REGISTRATIONS = 'Registrations';
const SHEET_TEAM_MEMBERS = 'Team Members';
const SHEET_PROJECT_EXPO_SLOTS = 'Project Expo Slots';
const SHEET_COMPETITION_SUMMARY = 'Competition Summary';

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

async function loadOrCreateWorkbook(): Promise<ExcelJS.Workbook> {
  await fs.mkdir(path.dirname(config.excelPath), { recursive: true });
  const workbook = new ExcelJS.Workbook();

  try {
    await fs.access(config.excelPath);
    await workbook.xlsx.readFile(config.excelPath);
  } catch {
    // Initialize all 4 sheets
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
      { metric: 'Total Project Expo teams', count: 0 },
      { metric: 'Total Project Expo solo participants', count: 0 },
    ]);

    await workbook.xlsx.writeFile(config.excelPath);
  }

  return workbook;
}

function updateCompetitionSummary(workbook: ExcelJS.Workbook) {
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  const summarySheet = workbook.getWorksheet(SHEET_COMPETITION_SUMMARY);
  if (!regSheet || !summarySheet) return;

  let projectExpoCount = 0;
  let agentMakingCount = 0;
  let promptEngineeringCount = 0;
  let reelMakingCount = 0;
  let totalParticipants = 0;
  let projectExpoTeams = 0;
  let projectExpoSolo = 0;

  regSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const comps = String(row.getCell(8).value || '');
    const partType = String(row.getCell(9).value || '');

    totalParticipants += 1;
    if (comps.includes('Project Expo')) {
      projectExpoCount += 1;
      if (partType === 'Team') projectExpoTeams += 1;
      else if (partType === 'Solo') projectExpoSolo += 1;
    }
    if (comps.includes('Agent Making')) agentMakingCount += 1;
    if (comps.includes('Prompt Engineering')) promptEngineeringCount += 1;
    if (comps.includes('Reel Making')) reelMakingCount += 1;
  });

  // Clear existing data rows in summarySheet
  while (summarySheet.rowCount > 1) {
    summarySheet.spliceRows(2, 1);
  }

  summarySheet.addRows([
    { metric: 'Total Project Expo registrations', count: projectExpoCount },
    { metric: 'Total Agent Making registrations', count: agentMakingCount },
    { metric: 'Total Prompt Engineering registrations', count: promptEngineeringCount },
    { metric: 'Total Reel Making registrations', count: reelMakingCount },
    { metric: 'Total participants', count: totalParticipants },
    { metric: 'Total Project Expo teams', count: projectExpoTeams },
    { metric: 'Total Project Expo solo participants', count: projectExpoSolo },
  ]);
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
}): Promise<{ registration?: StoredRegistration; error?: string; statusCode?: number }> {
  return withExcelLock(async () => {
    const workbook = await loadOrCreateWorkbook();
    const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS)!;
    const membersSheet = workbook.getWorksheet(SHEET_TEAM_MEMBERS)!;
    const slotsSheet = workbook.getWorksheet(SHEET_PROJECT_EXPO_SLOTS)!;

    // Prevent duplicate registration for the same authenticated user
    let alreadyRegistered = false;
    regSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const existingUserId = String(row.getCell(3).value || '').trim();
      if (existingUserId === params.userId) {
        alreadyRegistered = true;
      }
    });

    if (alreadyRegistered) {
      return {
        error: 'You have already submitted a registration. Duplicate submissions are not allowed.',
        statusCode: 409,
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
      params.competitions.join(', '),
      params.hasProjectExpo ? params.participationType : '',
      projectExpoSlotId,
      params.hasProjectExpo && params.participationType === 'Team' ? params.teamName : '',
      teamLeader,
      'Confirmed',
    ]);

    // Store contact number and slot ID as text
    regRow.getCell(6).numFmt = '@';
    regRow.getCell(10).numFmt = '@';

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
        selectedCompetitions: params.competitions,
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

export async function getRegistrationByUserId(
  userId: string
): Promise<StoredRegistration | null> {
  return withExcelLock(async () => {
    try {
      await fs.access(config.excelPath);
    } catch {
      return null;
    }

    const workbook = await loadOrCreateWorkbook();
    const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
    const membersSheet = workbook.getWorksheet(SHEET_TEAM_MEMBERS);
    if (!regSheet) return null;

    let found: StoredRegistration | null = null;

    regSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1 || found) return;
      const rowUserId = String(row.getCell(3).value || '').trim();
      if (rowUserId === userId) {
        const compsRaw = String(row.getCell(8).value || '');
        const selectedCompetitions = compsRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean) as CompetitionName[];

        found = {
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
        };
      }
    });

    if (found && membersSheet) {
      const regId = (found as StoredRegistration).registrationId;
      membersSheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        if (String(row.getCell(1).value || '').trim() === regId) {
          (found as StoredRegistration).teamMembers.push({
            fullName: String(row.getCell(5).value || ''),
            email: String(row.getCell(6).value || ''),
            contactNumber: String(row.getCell(7).value || ''),
            collegeName: String(row.getCell(8).value || ''),
          });
        }
      });
    }

    return found;
  });
}
