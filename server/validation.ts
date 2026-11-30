import { COMPETITIONS, CompetitionName, config } from './config';

export interface TeamMemberInput {
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
}

export interface RegistrationInput {
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  competitions: string[];
  participationType?: 'Solo' | 'Team' | '';
  teamName?: string;
  teamMembers?: TeamMemberInput[];
}

export interface ValidationErrors {
  [key: string]: string;
}

const NAME_REGEX = /^[A-Za-z\s'-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile: optional +91 or 91 (with optional space/hyphen), followed by 10 digits starting with 6-9
const INDIAN_MOBILE_REGEX = /^(?:\+91[\s-]?|91[\s-]?)?([6-9]\d{9})$/;

export function normalizeIndianPhone(phone: string): string | null {
  const cleaned = phone.trim().replace(/\s+/g, '');
  const match = cleaned.match(INDIAN_MOBILE_REGEX);
  if (!match) return null;
  return `+91 ${match[1]}`;
}

export function validateFullName(name: string): string | null {
  const trimmed = (name || '').trim();
  if (!trimmed) return 'Full Name is required.';
  if (trimmed.length < 2) return 'Full Name must be at least 2 characters.';
  if (!NAME_REGEX.test(trimmed)) {
    return 'Full Name can only contain letters, spaces, hyphens, and apostrophes.';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = (email || '').trim();
  if (!trimmed) return 'Email Address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validateContactNumber(phone: string): string | null {
  const trimmed = (phone || '').trim();
  if (!trimmed) return 'Contact Number is required.';
  if (!normalizeIndianPhone(trimmed)) {
    return 'Enter a valid 10-digit Indian mobile number (optional +91).';
  }
  return null;
}

export function validateCollegeName(college: string): string | null {
  const trimmed = (college || '').trim();
  if (!trimmed) return 'College Name is required.';
  if (trimmed.length < 2) return 'College Name must be at least 2 characters.';
  if (!/[A-Za-z0-9]/.test(trimmed)) {
    return 'Please enter a valid College Name.';
  }
  return null;
}

export function validateRegistrationInput(input: RegistrationInput): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized?: {
    fullName: string;
    email: string;
    contactNumber: string;
    collegeName: string;
    competitions: CompetitionName[];
    hasProjectExpo: boolean;
    participationType: 'Solo' | 'Team' | '';
    teamName: string;
    teamMembers: TeamMemberInput[];
  };
} {
  const errors: ValidationErrors = {};

  const fullNameErr = validateFullName(input.fullName);
  if (fullNameErr) errors.fullName = fullNameErr;

  const emailErr = validateEmail(input.email);
  if (emailErr) errors.email = emailErr;

  const contactErr = validateContactNumber(input.contactNumber);
  if (contactErr) errors.contactNumber = contactErr;

  const collegeErr = validateCollegeName(input.collegeName);
  if (collegeErr) errors.collegeName = collegeErr;

  const selectedCompetitions = Array.isArray(input.competitions)
    ? [
        ...new Set(
          input.competitions.filter((c): c is CompetitionName =>
            (COMPETITIONS as readonly string[]).includes(c)
          )
        ),
      ]
    : [];

  if (selectedCompetitions.length === 0) {
    errors.competitions = 'Please select at least one competition.';
  }

  const hasProjectExpo = selectedCompetitions.includes('Project Expo');
  let participationType: 'Solo' | 'Team' | '' = '';
  let teamName = '';
  const sanitizedMembers: TeamMemberInput[] = [];

  if (hasProjectExpo) {
    if (input.participationType !== 'Solo' && input.participationType !== 'Team') {
      errors.participationType = 'Please select Solo or Team for Project Expo.';
    } else {
      participationType = input.participationType;
    }

    if (participationType === 'Team') {
      const trimmedTeamName = (input.teamName || '').trim();
      if (!trimmedTeamName) {
        errors.teamName = 'Team Name is required for Team participation.';
      } else if (trimmedTeamName.length < 2) {
        errors.teamName = 'Team Name must be at least 2 characters.';
      } else {
        teamName = trimmedTeamName;
      }

      const members = Array.isArray(input.teamMembers) ? input.teamMembers : [];
      const maxAdditional = config.maxTeamSize - 1;

      if (members.length > maxAdditional) {
        errors.teamMembers = `Maximum team size is ${config.maxTeamSize} (including Team Leader).`;
      }

      const leaderEmail = (input.email || '').trim().toLowerCase();
      const leaderPhone = normalizeIndianPhone(input.contactNumber || '');
      const seenEmails = new Set<string>([leaderEmail]);
      const seenPhones = new Set<string>(leaderPhone ? [leaderPhone] : []);

      members.forEach((member, idx) => {
        const mNameErr = validateFullName(member.fullName);
        if (mNameErr) errors[`teamMembers.${idx}.fullName`] = mNameErr;

        const mEmailErr = validateEmail(member.email);
        if (mEmailErr) {
          errors[`teamMembers.${idx}.email`] = mEmailErr;
        } else {
          const normalizedEmail = member.email.trim().toLowerCase();
          if (normalizedEmail === leaderEmail) {
            errors[`teamMembers.${idx}.email`] =
              'Team Leader cannot be added again as a team member.';
          } else if (seenEmails.has(normalizedEmail)) {
            errors[`teamMembers.${idx}.email`] =
              'Duplicate email address within the team.';
          } else {
            seenEmails.add(normalizedEmail);
          }
        }

        const mPhoneErr = validateContactNumber(member.contactNumber);
        if (mPhoneErr) {
          errors[`teamMembers.${idx}.contactNumber`] = mPhoneErr;
        } else {
          const normalizedPhone = normalizeIndianPhone(member.contactNumber)!;
          if (leaderPhone && normalizedPhone === leaderPhone) {
            errors[`teamMembers.${idx}.contactNumber`] =
              'Team Leader cannot be added again as a team member.';
          } else if (seenPhones.has(normalizedPhone)) {
            errors[`teamMembers.${idx}.contactNumber`] =
              'Duplicate contact number within the team.';
          } else {
            seenPhones.add(normalizedPhone);
          }
        }

        const mCollegeErr = validateCollegeName(member.collegeName);
        if (mCollegeErr) errors[`teamMembers.${idx}.collegeName`] = mCollegeErr;

        sanitizedMembers.push({
          fullName: (member.fullName || '').trim(),
          email: (member.email || '').trim(),
          contactNumber: normalizeIndianPhone(member.contactNumber || '') || '',
          collegeName: (member.collegeName || '').trim(),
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
      contactNumber: normalizeIndianPhone(input.contactNumber)!,
      collegeName: input.collegeName.trim(),
      competitions: selectedCompetitions,
      hasProjectExpo,
      participationType,
      teamName,
      teamMembers: sanitizedMembers,
    },
  };
}
