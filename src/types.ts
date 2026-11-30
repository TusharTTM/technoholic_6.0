export interface User {
  userId: string;
  email: string;
  fullName: string;
}

export interface TeamMember {
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
}

export interface Registration {
  registrationId: string;
  registrationDateTime: string;
  userId: string;
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  selectedCompetitions: string[];
  participationType: 'Solo' | 'Team' | '';
  projectExpoSlotId: string;
  teamName: string;
  teamLeader: string;
  registrationStatus: string;
  teamMembers: TeamMember[];
}

export const COMPETITIONS = [
  {
    id: 'Project Expo',
    title: 'Project Expo',
    subtitle: 'Hardware & Software Showcase',
    mode: 'Solo or Team',
    badge: 'Slot ID Assigned',
  },
  {
    id: 'Agent Making',
    title: 'Agent Making',
    subtitle: 'Autonomous AI Workflows',
    mode: 'Individual Only',
    badge: 'Solo',
  },
  {
    id: 'Prompt Engineering',
    title: 'Prompt Engineering',
    subtitle: 'Precision LLM Crafting',
    mode: 'Individual Only',
    badge: 'Solo',
  },
  {
    id: 'Reel Making',
    title: 'Reel Making',
    subtitle: 'Tech Storytelling & Edits',
    mode: 'Individual Only',
    badge: 'Solo',
  },
] as const;
