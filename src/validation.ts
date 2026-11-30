import { TeamMember } from './types.ts';

const NAME_REGEX = /^[A-Za-z\s'-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_MOBILE_REGEX = /^(?:\+91[\s-]?|91[\s-]?)?([6-9]\d{9})$/;

export function normalizeIndianPhone(phone: string): string | null {
  const cleaned = phone.trim().replace(/\s+/g, '');
  const match = cleaned.match(INDIAN_MOBILE_REGEX);
  return match ? `+91 ${match[1]}` : null;
}

export function validateFullName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Full Name is required.';
  if (trimmed.length < 2) return 'Full Name must be at least 2 characters.';
  if (!NAME_REGEX.test(trimmed)) {
    return 'Only letters, spaces, hyphens, and apostrophes are allowed.';
  }
  return '';
}

export function validateEmail(email: string): string {
  const trimmed = email.trim();
  if (!trimmed) return 'Email Address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
  return '';
}

export function validateContactNumber(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return 'Contact Number is required.';
  if (!normalizeIndianPhone(trimmed)) {
    return 'Enter a valid 10-digit Indian mobile number (optional +91).';
  }
  return '';
}

export function validateCollegeName(college: string): string {
  const trimmed = college.trim();
  if (!trimmed) return 'College Name is required.';
  if (trimmed.length < 2) return 'College Name must be at least 2 characters.';
  if (!/[A-Za-z0-9]/.test(trimmed)) return 'Enter a valid College Name.';
  return '';
}

export function validateForm(params: {
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  competitions: string[];
  participationType: 'Solo' | 'Team' | '';
  teamName: string;
  teamMembers: TeamMember[];
  maxTeamSize: number;
}): Record<string, string> {
  const errors: Record<string, string> = {};

  const nameErr = validateFullName(params.fullName);
  if (nameErr) errors.fullName = nameErr;

  const emailErr = validateEmail(params.email);
  if (emailErr) errors.email = emailErr;

  const phoneErr = validateContactNumber(params.contactNumber);
  if (phoneErr) errors.contactNumber = phoneErr;

  const collegeErr = validateCollegeName(params.collegeName);
  if (collegeErr) errors.collegeName = collegeErr;

  if (params.competitions.length === 0) {
    errors.competitions = 'Select at least one competition.';
  } else if (new Set(params.competitions).size !== params.competitions.length) {
    errors.competitions = 'The same competition cannot be selected more than once.';
  }

  const hasProjectExpo = params.competitions.includes('Project Expo');
  if (hasProjectExpo) {
    if (params.participationType !== 'Solo' && params.participationType !== 'Team') {
      errors.participationType = 'Select Solo or Team for Project Expo.';
    }

    if (params.participationType === 'Team') {
      const tName = params.teamName.trim();
      if (!tName) {
        errors.teamName = 'Team Name is required for Team participation.';
      } else if (tName.length < 2) {
        errors.teamName = 'Team Name must be at least 2 characters.';
      }

      const leaderEmail = params.email.trim().toLowerCase();
      const leaderPhone = normalizeIndianPhone(params.contactNumber);
      const seenEmails = new Set<string>([leaderEmail]);
      const seenPhones = new Set<string>(leaderPhone ? [leaderPhone] : []);

      if (params.teamMembers.length > params.maxTeamSize - 1) {
        errors.teamMembers = `Maximum team size is ${params.maxTeamSize} (including Team Leader).`;
      }

      params.teamMembers.forEach((m, idx) => {
        const mNameErr = validateFullName(m.fullName);
        if (mNameErr) errors[`teamMembers.${idx}.fullName`] = mNameErr;

        const mEmailErr = validateEmail(m.email);
        if (mEmailErr) {
          errors[`teamMembers.${idx}.email`] = mEmailErr;
        } else {
          const normEmail = m.email.trim().toLowerCase();
          if (normEmail === leaderEmail) {
            errors[`teamMembers.${idx}.email`] =
              'Team Leader cannot be added again as a team member.';
          } else if (seenEmails.has(normEmail)) {
            errors[`teamMembers.${idx}.email`] = 'Duplicate email within the team.';
          } else {
            seenEmails.add(normEmail);
          }
        }

        const mPhoneErr = validateContactNumber(m.contactNumber);
        if (mPhoneErr) {
          errors[`teamMembers.${idx}.contactNumber`] = mPhoneErr;
        } else {
          const normPhone = normalizeIndianPhone(m.contactNumber)!;
          if (leaderPhone && normPhone === leaderPhone) {
            errors[`teamMembers.${idx}.contactNumber`] =
              'Team Leader cannot be added again as a team member.';
          } else if (seenPhones.has(normPhone)) {
            errors[`teamMembers.${idx}.contactNumber`] =
              'Duplicate contact number within the team.';
          } else {
            seenPhones.add(normPhone);
          }
        }

        const mCollegeErr = validateCollegeName(m.collegeName);
        if (mCollegeErr) errors[`teamMembers.${idx}.collegeName`] = mCollegeErr;
      });
    }
  }

  return errors;
}
