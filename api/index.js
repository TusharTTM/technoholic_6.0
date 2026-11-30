"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var import_express = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);

// server/config.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config();
var dataDir = process.env.VERCEL ? import_path.default.join("/tmp", "technoholic-data") : import_path.default.resolve(process.cwd(), "data");
var config = {
  port: Number(process.env.PORT) || 3001,
  jwtSecret: process.env.JWT_SECRET || "technoholic-6-0-dev-secret-key",
  organizerKey: process.env.ORGANIZER_KEY || "technoholic-admin-2026",
  maxTeamSize: Math.max(2, Number(process.env.MAX_TEAM_SIZE) || 4),
  dataDir,
  excelPath: import_path.default.join(dataDir, "technoholic_registrations.xlsx"),
  usersPath: import_path.default.join(dataDir, "users.json"),
  graph: {
    tenantId: process.env.AZURE_TENANT_ID || "",
    clientId: process.env.AZURE_CLIENT_ID || "",
    clientSecret: process.env.AZURE_CLIENT_SECRET || "",
    driveId: process.env.EXCEL_DRIVE_ID || "",
    itemId: process.env.EXCEL_ITEM_ID || ""
  }
};
var COMPETITIONS = [
  "Project Expo",
  "Agent Making",
  "Prompt Engineering",
  "Reel Making"
];

// server/auth.ts
var import_promises = __toESM(require("fs/promises"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var import_crypto = __toESM(require("crypto"), 1);
var userLock = Promise.resolve();
function withUserLock(fn) {
  const next = userLock.then(fn, fn);
  userLock = next.then(
    () => void 0,
    () => void 0
  );
  return next;
}
async function ensureUsersFile() {
  await import_promises.default.mkdir(import_path2.default.dirname(config.usersPath), { recursive: true });
  try {
    const raw = await import_promises.default.readFile(config.usersPath, "utf-8");
    return JSON.parse(raw);
  } catch {
    await import_promises.default.writeFile(config.usersPath, "[]", "utf-8");
    return [];
  }
}
async function createUser(fullName, email, password) {
  return withUserLock(async () => {
    const users = await ensureUsersFile();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (existing) {
      return { error: "An account with this email already exists." };
    }
    const passwordHash = await import_bcryptjs.default.hash(password, 10);
    const newUser = {
      id: `USR-${import_crypto.default.randomBytes(4).toString("hex").toUpperCase()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      passwordHash,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    users.push(newUser);
    await import_promises.default.writeFile(config.usersPath, JSON.stringify(users, null, 2), "utf-8");
    return {
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        createdAt: newUser.createdAt
      }
    };
  });
}
async function authenticateUser(email, password) {
  const users = await ensureUsersFile();
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    return { error: "Invalid email or password." };
  }
  const valid = await import_bcryptjs.default.compare(password, user.passwordHash);
  if (!valid) {
    return { error: "Invalid email or password." };
  }
  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      createdAt: user.createdAt
    }
  };
}
function signAuthToken(payload) {
  return import_jsonwebtoken.default.sign(payload, config.jwtSecret, { expiresIn: "7d" });
}
function requireAuth(req, res, next) {
  const token = req.cookies?.technoholic_token || (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null);
  if (!token) {
    res.status(401).json({ error: "Authentication required. Please log in." });
    return;
  }
  try {
    const decoded = import_jsonwebtoken.default.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Session expired or invalid. Please log in again." });
  }
}

// server/validation.ts
var NAME_REGEX = /^[A-Za-z\s'-]+$/;
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var INDIAN_MOBILE_REGEX = /^(?:\+91[\s-]?|91[\s-]?)?([6-9]\d{9})$/;
function normalizeIndianPhone(phone) {
  const cleaned = phone.trim().replace(/\s+/g, "");
  const match = cleaned.match(INDIAN_MOBILE_REGEX);
  if (!match) return null;
  return `+91 ${match[1]}`;
}
function validateFullName(name) {
  const trimmed = (name || "").trim();
  if (!trimmed) return "Full Name is required.";
  if (trimmed.length < 2) return "Full Name must be at least 2 characters.";
  if (!NAME_REGEX.test(trimmed)) {
    return "Full Name can only contain letters, spaces, hyphens, and apostrophes.";
  }
  return null;
}
function validateEmail(email) {
  const trimmed = (email || "").trim();
  if (!trimmed) return "Email Address is required.";
  if (!EMAIL_REGEX.test(trimmed)) return "Please enter a valid email address.";
  return null;
}
function validateContactNumber(phone) {
  const trimmed = (phone || "").trim();
  if (!trimmed) return "Contact Number is required.";
  if (!normalizeIndianPhone(trimmed)) {
    return "Enter a valid 10-digit Indian mobile number (optional +91).";
  }
  return null;
}
function validateCollegeName(college) {
  const trimmed = (college || "").trim();
  if (!trimmed) return "College Name is required.";
  if (trimmed.length < 2) return "College Name must be at least 2 characters.";
  if (!/[A-Za-z0-9]/.test(trimmed)) {
    return "Please enter a valid College Name.";
  }
  return null;
}
function validateRegistrationInput(input) {
  const errors = {};
  const fullNameErr = validateFullName(input.fullName);
  if (fullNameErr) errors.fullName = fullNameErr;
  const emailErr = validateEmail(input.email);
  if (emailErr) errors.email = emailErr;
  const contactErr = validateContactNumber(input.contactNumber);
  if (contactErr) errors.contactNumber = contactErr;
  const collegeErr = validateCollegeName(input.collegeName);
  if (collegeErr) errors.collegeName = collegeErr;
  const selectedCompetitions = Array.isArray(input.competitions) ? [
    ...new Set(
      input.competitions.filter(
        (c) => COMPETITIONS.includes(c)
      )
    )
  ] : [];
  if (selectedCompetitions.length === 0) {
    errors.competitions = "Please select at least one competition.";
  }
  const hasProjectExpo = selectedCompetitions.includes("Project Expo");
  let participationType = "";
  let teamName = "";
  const sanitizedMembers = [];
  if (hasProjectExpo) {
    if (input.participationType !== "Solo" && input.participationType !== "Team") {
      errors.participationType = "Please select Solo or Team for Project Expo.";
    } else {
      participationType = input.participationType;
    }
    if (participationType === "Team") {
      const trimmedTeamName = (input.teamName || "").trim();
      if (!trimmedTeamName) {
        errors.teamName = "Team Name is required for Team participation.";
      } else if (trimmedTeamName.length < 2) {
        errors.teamName = "Team Name must be at least 2 characters.";
      } else {
        teamName = trimmedTeamName;
      }
      const members = Array.isArray(input.teamMembers) ? input.teamMembers : [];
      const maxAdditional = config.maxTeamSize - 1;
      if (members.length > maxAdditional) {
        errors.teamMembers = `Maximum team size is ${config.maxTeamSize} (including Team Leader).`;
      }
      const leaderEmail = (input.email || "").trim().toLowerCase();
      const leaderPhone = normalizeIndianPhone(input.contactNumber || "");
      const seenEmails = /* @__PURE__ */ new Set([leaderEmail]);
      const seenPhones = new Set(leaderPhone ? [leaderPhone] : []);
      members.forEach((member, idx) => {
        const mNameErr = validateFullName(member.fullName);
        if (mNameErr) errors[`teamMembers.${idx}.fullName`] = mNameErr;
        const mEmailErr = validateEmail(member.email);
        if (mEmailErr) {
          errors[`teamMembers.${idx}.email`] = mEmailErr;
        } else {
          const normalizedEmail = member.email.trim().toLowerCase();
          if (normalizedEmail === leaderEmail) {
            errors[`teamMembers.${idx}.email`] = "Team Leader cannot be added again as a team member.";
          } else if (seenEmails.has(normalizedEmail)) {
            errors[`teamMembers.${idx}.email`] = "Duplicate email address within the team.";
          } else {
            seenEmails.add(normalizedEmail);
          }
        }
        const mPhoneErr = validateContactNumber(member.contactNumber);
        if (mPhoneErr) {
          errors[`teamMembers.${idx}.contactNumber`] = mPhoneErr;
        } else {
          const normalizedPhone = normalizeIndianPhone(member.contactNumber);
          if (leaderPhone && normalizedPhone === leaderPhone) {
            errors[`teamMembers.${idx}.contactNumber`] = "Team Leader cannot be added again as a team member.";
          } else if (seenPhones.has(normalizedPhone)) {
            errors[`teamMembers.${idx}.contactNumber`] = "Duplicate contact number within the team.";
          } else {
            seenPhones.add(normalizedPhone);
          }
        }
        const mCollegeErr = validateCollegeName(member.collegeName);
        if (mCollegeErr) errors[`teamMembers.${idx}.collegeName`] = mCollegeErr;
        sanitizedMembers.push({
          fullName: (member.fullName || "").trim(),
          email: (member.email || "").trim(),
          contactNumber: normalizeIndianPhone(member.contactNumber || "") || "",
          collegeName: (member.collegeName || "").trim()
        });
      });
    }
  }
  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }
  return {
    valid: true,
    errors: {},
    sanitized: {
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      contactNumber: normalizeIndianPhone(input.contactNumber),
      collegeName: input.collegeName.trim(),
      competitions: selectedCompetitions,
      hasProjectExpo,
      participationType,
      teamName,
      teamMembers: sanitizedMembers
    }
  };
}

// server/excelService.ts
var import_exceljs = __toESM(require("exceljs"), 1);
var import_promises2 = __toESM(require("fs/promises"), 1);
var import_path3 = __toESM(require("path"), 1);
var import_crypto2 = __toESM(require("crypto"), 1);
var SHEET_REGISTRATIONS = "Registrations";
var SHEET_TEAM_MEMBERS = "Team Members";
var SHEET_PROJECT_EXPO_SLOTS = "Project Expo Slots";
var SHEET_COMPETITION_SUMMARY = "Competition Summary";
var SHEET_SUBMISSIONS = "Submissions";
var excelLock = Promise.resolve();
function withExcelLock(fn) {
  const next = excelLock.then(fn, fn);
  excelLock = next.then(
    () => void 0,
    () => void 0
  );
  return next;
}
function styleHeaderRow(row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F172A" }
  };
  row.alignment = { vertical: "middle", horizontal: "left" };
  row.height = 24;
}
function createRegistrationsSheet(workbook) {
  const regSheet = workbook.addWorksheet(SHEET_REGISTRATIONS);
  regSheet.columns = [
    { header: "Registration ID", key: "registrationId", width: 20 },
    { header: "Registration Date & Time", key: "registrationDateTime", width: 24 },
    { header: "User ID", key: "userId", width: 16 },
    { header: "Full Name", key: "fullName", width: 24 },
    { header: "Email", key: "email", width: 28 },
    { header: "Contact Number", key: "contactNumber", width: 18 },
    { header: "College Name", key: "collegeName", width: 28 },
    { header: "Selected Competitions", key: "selectedCompetitions", width: 38 },
    { header: "Project Expo Participation Type", key: "participationType", width: 28 },
    { header: "Project Expo Slot ID", key: "projectExpoSlotId", width: 20 },
    { header: "Team Name", key: "teamName", width: 22 },
    { header: "Team Leader", key: "teamLeader", width: 24 },
    { header: "Registration Status", key: "registrationStatus", width: 18 }
  ];
  styleHeaderRow(regSheet.getRow(1));
  return regSheet;
}
function createTeamMembersSheet(workbook) {
  const membersSheet = workbook.addWorksheet(SHEET_TEAM_MEMBERS);
  membersSheet.columns = [
    { header: "Registration ID", key: "registrationId", width: 20 },
    { header: "Project Expo Slot ID", key: "projectExpoSlotId", width: 20 },
    { header: "Team Name", key: "teamName", width: 22 },
    { header: "Team Leader", key: "teamLeader", width: 24 },
    { header: "Member Name", key: "memberName", width: 24 },
    { header: "Member Email", key: "memberEmail", width: 28 },
    { header: "Member Contact Number", key: "memberContactNumber", width: 22 },
    { header: "Member College Name", key: "memberCollegeName", width: 28 }
  ];
  styleHeaderRow(membersSheet.getRow(1));
  return membersSheet;
}
function createProjectExpoSlotsSheet(workbook) {
  const slotsSheet = workbook.addWorksheet(SHEET_PROJECT_EXPO_SLOTS);
  slotsSheet.columns = [
    { header: "Slot ID", key: "slotId", width: 14 },
    { header: "Registration ID", key: "registrationId", width: 20 },
    { header: "Team Name", key: "teamName", width: 22 },
    { header: "Participation Type", key: "participationType", width: 18 },
    { header: "Team Leader / Participant Name", key: "participantName", width: 30 },
    { header: "College Name", key: "collegeName", width: 28 },
    { header: "Registration Date", key: "registrationDate", width: 24 }
  ];
  styleHeaderRow(slotsSheet.getRow(1));
  return slotsSheet;
}
function createSubmissionsSheet(workbook) {
  const subSheet = workbook.addWorksheet(SHEET_SUBMISSIONS);
  subSheet.columns = [
    { header: "Submission ID", key: "submissionId", width: 20 },
    { header: "Submitted At", key: "submittedAt", width: 26 },
    { header: "User ID", key: "userId", width: 16 },
    { header: "Full Name", key: "fullName", width: 24 },
    { header: "Email", key: "email", width: 28 },
    { header: "Contact Number", key: "contactNumber", width: 18 },
    { header: "College Name", key: "collegeName", width: 28 },
    { header: "Event", key: "event", width: 22 },
    { header: "Participation Type", key: "participationType", width: 20 },
    { header: "Slot ID", key: "slotId", width: 14 },
    { header: "Status", key: "status", width: 14 }
  ];
  styleHeaderRow(subSheet.getRow(1));
  return subSheet;
}
function createSummarySheet(workbook) {
  const summarySheet = workbook.addWorksheet(SHEET_COMPETITION_SUMMARY);
  summarySheet.columns = [
    { header: "Metric", key: "metric", width: 36 },
    { header: "Count", key: "count", width: 16 }
  ];
  styleHeaderRow(summarySheet.getRow(1));
  summarySheet.addRows([
    { metric: "Total Project Expo registrations", count: 0 },
    { metric: "Total Agent Making registrations", count: 0 },
    { metric: "Total Prompt Engineering registrations", count: 0 },
    { metric: "Total Reel Making registrations", count: 0 },
    { metric: "Total participants", count: 0 },
    { metric: "Total submissions", count: 0 },
    { metric: "Total Project Expo teams", count: 0 },
    { metric: "Total Project Expo solo participants", count: 0 }
  ]);
  return summarySheet;
}
function backfillSubmissionsFromRegistrations(workbook) {
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
  if (!regSheet || !subSheet) return;
  if (subSheet.rowCount > 1) return;
  regSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const competitions = String(row.getCell(8).value || "").split(",").map((s) => s.trim()).filter(Boolean);
    for (const comp of competitions) {
      const isProjectExpo = comp === "Project Expo";
      const sRow = subSheet.addRow([
        String(row.getCell(1).value || ""),
        String(row.getCell(2).value || ""),
        String(row.getCell(3).value || ""),
        String(row.getCell(4).value || ""),
        String(row.getCell(5).value || ""),
        String(row.getCell(6).value || ""),
        String(row.getCell(7).value || ""),
        comp,
        isProjectExpo ? String(row.getCell(9).value || "") : "",
        isProjectExpo ? String(row.getCell(10).value || "") : "",
        String(row.getCell(13).value || "Confirmed")
      ]);
      sRow.getCell(6).numFmt = "@";
      sRow.getCell(10).numFmt = "@";
    }
  });
}
async function loadOrCreateWorkbook() {
  await import_promises2.default.mkdir(import_path3.default.dirname(config.excelPath), { recursive: true });
  const exists = await import_promises2.default.access(config.excelPath).then(() => true).catch(() => false);
  if (exists) {
    const workbook2 = new import_exceljs.default.Workbook();
    await workbook2.xlsx.readFile(config.excelPath);
    if (!workbook2.getWorksheet(SHEET_SUBMISSIONS)) {
      createSubmissionsSheet(workbook2);
      backfillSubmissionsFromRegistrations(workbook2);
      await workbook2.xlsx.writeFile(config.excelPath);
    }
    return workbook2;
  }
  const workbook = new import_exceljs.default.Workbook();
  createRegistrationsSheet(workbook);
  createTeamMembersSheet(workbook);
  createProjectExpoSlotsSheet(workbook);
  createSummarySheet(workbook);
  createSubmissionsSheet(workbook);
  await workbook.xlsx.writeFile(config.excelPath);
  return workbook;
}
function updateCompetitionSummary(workbook) {
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
  const summarySheet = workbook.getWorksheet(SHEET_COMPETITION_SUMMARY);
  if (!summarySheet) return;
  let projectExpoCount = 0;
  let agentMakingCount = 0;
  let promptEngineeringCount = 0;
  let reelMakingCount = 0;
  subSheet?.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const event = String(row.getCell(8).value || "").trim();
    if (event === "Project Expo") projectExpoCount += 1;
    else if (event === "Agent Making") agentMakingCount += 1;
    else if (event === "Prompt Engineering") promptEngineeringCount += 1;
    else if (event === "Reel Making") reelMakingCount += 1;
  });
  let projectExpoTeams = 0;
  let projectExpoSolo = 0;
  let totalSubmissions = 0;
  const uniqueParticipants = /* @__PURE__ */ new Set();
  regSheet?.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    totalSubmissions += 1;
    uniqueParticipants.add(String(row.getCell(3).value || "").trim());
    const comps = String(row.getCell(8).value || "");
    const partType = String(row.getCell(9).value || "");
    if (comps.includes("Project Expo")) {
      if (partType === "Team") projectExpoTeams += 1;
      else if (partType === "Solo") projectExpoSolo += 1;
    }
  });
  const summaryRows = [
    { metric: "Total Project Expo registrations", count: projectExpoCount },
    { metric: "Total Agent Making registrations", count: agentMakingCount },
    { metric: "Total Prompt Engineering registrations", count: promptEngineeringCount },
    { metric: "Total Reel Making registrations", count: reelMakingCount },
    { metric: "Total participants", count: uniqueParticipants.size },
    { metric: "Total submissions", count: totalSubmissions },
    { metric: "Total Project Expo teams", count: projectExpoTeams },
    { metric: "Total Project Expo solo participants", count: projectExpoSolo }
  ];
  summaryRows.forEach((summaryRow, index) => {
    const row = summarySheet.getRow(index + 2);
    row.getCell(1).value = summaryRow.metric;
    row.getCell(2).value = summaryRow.count;
  });
  for (let rowNumber = summaryRows.length + 2; rowNumber <= summarySheet.rowCount; rowNumber++) {
    const row = summarySheet.getRow(rowNumber);
    row.getCell(1).value = null;
    row.getCell(2).value = null;
  }
}
function getRegisteredEventsFromWorkbook(workbook, userId) {
  const events = /* @__PURE__ */ new Set();
  const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
  if (subSheet) {
    subSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      if (String(row.getCell(3).value || "").trim() !== userId) return;
      const event = String(row.getCell(8).value || "").trim();
      if (event) events.add(event);
    });
    return events;
  }
  const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
  regSheet?.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    if (String(row.getCell(3).value || "").trim() !== userId) return;
    String(row.getCell(8).value || "").split(",").map((s) => s.trim()).filter(Boolean).forEach((comp) => events.add(comp));
  });
  return events;
}
function getNextSlotId(slotsSheet) {
  let maxNum = 6e3;
  slotsSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const val = String(row.getCell(1).value || "").trim();
    const match = val.match(/^T(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  return `T${maxNum + 1}`;
}
async function saveRegistrationToExcel(params) {
  return withExcelLock(async () => {
    const workbook = await loadOrCreateWorkbook();
    const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
    const membersSheet = workbook.getWorksheet(SHEET_TEAM_MEMBERS);
    const slotsSheet = workbook.getWorksheet(SHEET_PROJECT_EXPO_SLOTS);
    const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
    const requestedEventList = [...new Set(params.competitions)];
    const registeredEvents = getRegisteredEventsFromWorkbook(workbook, params.userId);
    const alreadyRegistered = requestedEventList.filter(
      (event) => registeredEvents.has(event)
    );
    if (alreadyRegistered.length > 0) {
      return {
        error: `You have already registered for ${alreadyRegistered.join(", ")}. Each account can participate in each event only once.`,
        statusCode: 409,
        events: alreadyRegistered
      };
    }
    const registrationId = `REG-${import_crypto2.default.randomBytes(4).toString("hex").toUpperCase()}`;
    const registrationDateTime = (/* @__PURE__ */ new Date()).toISOString();
    const projectExpoSlotId = params.hasProjectExpo ? getNextSlotId(slotsSheet) : "";
    const teamLeader = params.hasProjectExpo && params.participationType === "Team" ? params.fullName : "";
    const regRow = regSheet.addRow([
      registrationId,
      registrationDateTime,
      params.userId,
      params.fullName,
      params.email,
      params.contactNumber,
      params.collegeName,
      requestedEventList.join(", "),
      params.hasProjectExpo ? params.participationType : "",
      projectExpoSlotId,
      params.hasProjectExpo && params.participationType === "Team" ? params.teamName : "",
      teamLeader,
      "Confirmed"
    ]);
    regRow.getCell(6).numFmt = "@";
    regRow.getCell(10).numFmt = "@";
    for (const event of requestedEventList) {
      const isProjectExpo = event === "Project Expo";
      const sRow = subSheet.addRow([
        registrationId,
        registrationDateTime,
        params.userId,
        params.fullName,
        params.email,
        params.contactNumber,
        params.collegeName,
        event,
        isProjectExpo ? params.participationType : "",
        isProjectExpo ? projectExpoSlotId : "",
        "Confirmed"
      ]);
      sRow.getCell(6).numFmt = "@";
      sRow.getCell(10).numFmt = "@";
    }
    if (params.hasProjectExpo) {
      const slotRow = slotsSheet.addRow([
        projectExpoSlotId,
        registrationId,
        params.participationType === "Team" ? params.teamName : "Individual",
        params.participationType,
        params.fullName,
        params.collegeName,
        registrationDateTime
      ]);
      slotRow.getCell(1).numFmt = "@";
      if (params.participationType === "Team" && params.teamMembers.length > 0) {
        for (const member of params.teamMembers) {
          const mRow = membersSheet.addRow([
            registrationId,
            projectExpoSlotId,
            params.teamName,
            params.fullName,
            member.fullName,
            member.email,
            member.contactNumber,
            member.collegeName
          ]);
          mRow.getCell(2).numFmt = "@";
          mRow.getCell(7).numFmt = "@";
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
        participationType: params.hasProjectExpo ? params.participationType : "",
        projectExpoSlotId,
        teamName: params.hasProjectExpo && params.participationType === "Team" ? params.teamName : "",
        teamLeader,
        registrationStatus: "Confirmed",
        teamMembers: params.teamMembers
      }
    };
  });
}
async function getRegistrationsByUserId(userId) {
  return withExcelLock(async () => {
    try {
      await import_promises2.default.access(config.excelPath);
    } catch {
      return [];
    }
    const workbook = await loadOrCreateWorkbook();
    const regSheet = workbook.getWorksheet(SHEET_REGISTRATIONS);
    const membersSheet = workbook.getWorksheet(SHEET_TEAM_MEMBERS);
    if (!regSheet) return [];
    const registrations = [];
    regSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const rowUserId = String(row.getCell(3).value || "").trim();
      if (rowUserId !== userId) return;
      const compsRaw = String(row.getCell(8).value || "");
      const selectedCompetitions = compsRaw.split(",").map((s) => s.trim()).filter(Boolean);
      registrations.push({
        registrationId: String(row.getCell(1).value || ""),
        registrationDateTime: String(row.getCell(2).value || ""),
        userId: rowUserId,
        fullName: String(row.getCell(4).value || ""),
        email: String(row.getCell(5).value || ""),
        contactNumber: String(row.getCell(6).value || ""),
        collegeName: String(row.getCell(7).value || ""),
        selectedCompetitions,
        participationType: String(row.getCell(9).value || ""),
        projectExpoSlotId: String(row.getCell(10).value || ""),
        teamName: String(row.getCell(11).value || ""),
        teamLeader: String(row.getCell(12).value || ""),
        registrationStatus: String(row.getCell(13).value || "Confirmed"),
        teamMembers: []
      });
    });
    if (membersSheet && registrations.length > 0) {
      const byId = new Map(registrations.map((r) => [r.registrationId, r]));
      membersSheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const regId = String(row.getCell(1).value || "").trim();
        const registration = byId.get(regId);
        if (!registration) return;
        registration.teamMembers.push({
          fullName: String(row.getCell(5).value || ""),
          email: String(row.getCell(6).value || ""),
          contactNumber: String(row.getCell(7).value || ""),
          collegeName: String(row.getCell(8).value || "")
        });
      });
    }
    return registrations;
  });
}
async function getAllSubmissions() {
  return withExcelLock(async () => {
    try {
      await import_promises2.default.access(config.excelPath);
    } catch {
      return [];
    }
    const workbook = await loadOrCreateWorkbook();
    const subSheet = workbook.getWorksheet(SHEET_SUBMISSIONS);
    if (!subSheet) return [];
    const submissions = [];
    subSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      submissions.push({
        submissionId: String(row.getCell(1).value || ""),
        submittedAt: String(row.getCell(2).value || ""),
        userId: String(row.getCell(3).value || "").trim(),
        fullName: String(row.getCell(4).value || ""),
        email: String(row.getCell(5).value || ""),
        contactNumber: String(row.getCell(6).value || ""),
        collegeName: String(row.getCell(7).value || ""),
        event: String(row.getCell(8).value || "").trim(),
        participationType: String(row.getCell(9).value || ""),
        slotId: String(row.getCell(10).value || ""),
        registrationStatus: String(row.getCell(11).value || "Confirmed")
      });
    });
    return submissions;
  });
}

// server/security.ts
var import_crypto3 = __toESM(require("crypto"), 1);
function timingSafeEqualString(a, b) {
  const aBuf = Buffer.from(String(a));
  const bBuf = Buffer.from(String(b));
  if (aBuf.length !== bBuf.length) {
    import_crypto3.default.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return import_crypto3.default.timingSafeEqual(aBuf, bBuf);
}
function isValidOrganizerKey(headerValue) {
  if (typeof headerValue !== "string" || headerValue.length === 0) return false;
  return timingSafeEqualString(headerValue, config.organizerKey);
}
function applySecurityHeaders(_req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cache-Control", "no-store");
  next();
}

// server/index.ts
var import_exceljs2 = __toESM(require("exceljs"), 1);
var app = (0, import_express.default)();
app.disable("x-powered-by");
app.use(applySecurityHeaders);
app.use(
  (0, import_cors.default)({
    origin: true,
    credentials: true
  })
);
app.use(import_express.default.json({ limit: "100kb" }));
app.use((0, import_cookie_parser.default)());
var COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1e3
};
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", event: "Technoholic 6.0" });
});
app.get("/api/config", (_req, res) => {
  res.json({
    maxTeamSize: config.maxTeamSize,
    competitions: COMPETITIONS
  });
});
app.post("/api/auth/signup", async (req, res) => {
  const { fullName, email, password } = req.body || {};
  const nameErr = validateFullName(fullName);
  if (nameErr) {
    res.status(400).json({ error: nameErr, field: "fullName" });
    return;
  }
  const emailErr = validateEmail(email);
  if (emailErr) {
    res.status(400).json({ error: emailErr, field: "email" });
    return;
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters.", field: "password" });
    return;
  }
  const result = await createUser(fullName, email, password);
  if (result.error || !result.user) {
    res.status(409).json({ error: result.error || "Could not create account." });
    return;
  }
  const token = signAuthToken({
    userId: result.user.id,
    email: result.user.email,
    fullName: result.user.fullName
  });
  res.cookie("technoholic_token", token, COOKIE_OPTIONS);
  res.status(201).json({ user: result.user });
});
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }
  const result = await authenticateUser(email, password);
  if (result.error || !result.user) {
    res.status(401).json({ error: result.error || "Invalid credentials." });
    return;
  }
  const token = signAuthToken({
    userId: result.user.id,
    email: result.user.email,
    fullName: result.user.fullName
  });
  res.cookie("technoholic_token", token, COOKIE_OPTIONS);
  res.json({ user: result.user });
});
app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie("technoholic_token", COOKIE_OPTIONS);
  res.json({ ok: true });
});
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});
app.get(
  "/api/registrations/me",
  requireAuth,
  async (req, res) => {
    try {
      const registrations = await getRegistrationsByUserId(req.user.userId);
      const registeredEvents = [
        ...new Set(registrations.flatMap((registration) => registration.selectedCompetitions))
      ];
      res.json({
        registrations,
        registeredEvents,
        registration: registrations[registrations.length - 1] ?? null
      });
    } catch (err) {
      console.error("Failed to fetch registrations:", err);
      res.status(500).json({ error: "Failed to retrieve your registrations. Please try again." });
    }
  }
);
app.post(
  "/api/registrations",
  requireAuth,
  async (req, res) => {
    const validation = validateRegistrationInput(req.body || {});
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({
        error: "Validation failed. Please check the highlighted fields.",
        errors: validation.errors
      });
      return;
    }
    try {
      const result = await saveRegistrationToExcel({
        userId: req.user.userId,
        ...validation.sanitized
      });
      if (result.error || !result.registration) {
        res.status(result.statusCode || 500).json({
          error: result.error || "Failed to save your registration. Please try again.",
          events: result.events
        });
        return;
      }
      res.status(201).json({ registration: result.registration });
    } catch (err) {
      console.error("Registration save error:", err);
      res.status(500).json({
        error: "Failed to save your registration. Please try again."
      });
    }
  }
);
app.get("/api/organizer/data", async (req, res) => {
  if (!isValidOrganizerKey(req.headers["x-organizer-key"])) {
    res.status(403).json({ error: "Invalid organizer key." });
    return;
  }
  try {
    const workbook = new import_exceljs2.default.Workbook();
    await workbook.xlsx.readFile(config.excelPath);
    const regSheet = workbook.getWorksheet("Registrations");
    const summarySheet = workbook.getWorksheet("Competition Summary");
    const registrations = [];
    regSheet?.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      registrations.push({
        registrationId: String(row.getCell(1).value || ""),
        registrationDateTime: String(row.getCell(2).value || ""),
        userId: String(row.getCell(3).value || ""),
        fullName: String(row.getCell(4).value || ""),
        email: String(row.getCell(5).value || ""),
        contactNumber: String(row.getCell(6).value || ""),
        collegeName: String(row.getCell(7).value || ""),
        selectedCompetitions: String(row.getCell(8).value || ""),
        participationType: String(row.getCell(9).value || ""),
        projectExpoSlotId: String(row.getCell(10).value || ""),
        teamName: String(row.getCell(11).value || ""),
        teamLeader: String(row.getCell(12).value || ""),
        registrationStatus: String(row.getCell(13).value || "")
      });
    });
    const summary = [];
    summarySheet?.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      summary.push({
        metric: String(row.getCell(1).value || ""),
        count: Number(row.getCell(2).value || 0)
      });
    });
    const submissions = await getAllSubmissions();
    res.json({ registrations, summary, submissions });
  } catch {
    res.json({ registrations: [], summary: [], submissions: [] });
  }
});
app.get("/api/organizer/workbook", async (req, res) => {
  if (!isValidOrganizerKey(req.headers["x-organizer-key"])) {
    res.status(403).json({ error: "Unauthorized. Valid organizer key required." });
    return;
  }
  try {
    res.download(config.excelPath, "technoholic_registrations.xlsx");
  } catch {
    res.status(404).json({ error: "Workbook not yet created." });
  }
});
if (!process.env.VERCEL) {
  if (config.jwtSecret === "technoholic-6-0-dev-secret-key") {
    console.warn("[security] WARNING: JWT_SECRET is not set \u2014 using the built-in development secret. Set JWT_SECRET before deploying.");
  }
  if (!process.env.ORGANIZER_KEY) {
    console.warn("[security] WARNING: ORGANIZER_KEY is not set \u2014 using the built-in development organizer key. Set ORGANIZER_KEY before deploying.");
  }
  app.listen(config.port, "0.0.0.0", () => {
    console.log(`Technoholic 6.0 API server listening on http://0.0.0.0:${config.port}`);
  });
}
var index_default = app;
