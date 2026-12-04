import type { CanonicalPillar } from '@/types/communio';

export const PILLAR_ACCESS_RIGHTS: Record<
  CanonicalPillar,
  {
    title: string;
    subtitle: string;
    rights: string[];
  }
> = {
  pillar_weekend: {
    title: 'Pillar 1: The Weekend',
    subtitle: 'Candidate Inviting, Venue Arrangements & Sunday Salubong',
    rights: [
      'Full management of Weekend batches, Candidate registrations, rooming, nametags & pre-weekend preparations',
      'Access to the Pillar Hub, Master Calendar, and Community Profile Directory',
      'Preview access to Presenting Team & Encountered Member interfaces',
      'Submit Pillar entries & revisions for ZET review',
    ],
  },
  pillar_teams: {
    title: 'Pillar 2: Teams',
    subtitle: 'Presenting Teams Discernment, Deeper Weekend & Talk Workshopping',
    rights: [
      'Full management of Presenting Teams roster, Pre-Team discernment, Deeper Weekend & Talk Workshopping Guide (Sets 1–3)',
      'Full access to the Weekend Talk Outlines & Mentality Library',
      'Access to the Pillar Hub, Master Calendar, and Presenting Team schedules',
      'Preview access to Presenting Team & Encountered Member interfaces',
    ],
  },
  pillar_community: {
    title: 'Pillar 3: Community',
    subtitle: '4th-Night Reunions, Love Circles, 90-Day Dialogue & Enrichments',
    rights: [
      'Full management of Love Circles / Living Cells, 4th-Night Reunions, and Diocesan Community Gatherings',
      'Full access to the Enrichment Outlines & Mentality Library',
      'Access to the Pillar Hub, Master Calendar, and Member Directory',
      'Preview access to Presenting Team & Encountered Member interfaces',
    ],
  },
  pillar_structure: {
    title: 'Pillar 4: Structure',
    subtitle: 'Zone Board Stewardship, Finance, Secretariat & Safe Environment',
    rights: [
      'Full access to Financial ledgers, Secretariat minutes, Safe Environment care & Change History',
      'Access to the Pillar Hub, Master Calendar, and Document Library',
      'Preview access to Presenting Team & Encountered Member interfaces',
      'Submit stewardship proposals and financial reports for ZET review',
    ],
  },
};
