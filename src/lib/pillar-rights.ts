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
    subtitle: 'Candidate Recruitment, Staging, Logistics & Sunday Salubong',
    rights: [
      'Full management of Weekend batches, Candidate pipeline, rooming, nametags & pre-weekend logistics',
      'Access to the Pillar Workspace, Master Calendar, and Community Profile Directory',
      'Preview access to Presenting Team & Encountered Member interfaces',
      'Submit Pillar entries & revisions for ZET governance review',
    ],
  },
  pillar_teams: {
    title: 'Pillar 2: Teams',
    subtitle: 'Presenting Teams Discernment, Deeper Weekend & Talk Workshopping',
    rights: [
      'Full management of Presenting Teams roster, Pre-Team discernment, Deeper Weekend & Talk Workshopping Matrix (Sets 1–3)',
      'Super-Admin access to the Weekend Talk Outlines & Mentality Library',
      'Access to the Pillar Workspace, Master Calendar, and Presenting Team schedules',
      'Preview access to Presenting Team & Encountered Member interfaces',
    ],
  },
  pillar_community: {
    title: 'Pillar 3: Community',
    subtitle: '4th-Night Reunions, Love Circles, 90-Day Dialogue & Enrichments',
    rights: [
      'Full management of Love Circles / Living Cells, 4th-Night Reunions, and Diocesan Community Gatherings',
      'Super-Admin access to the Enrichment Outlines & Mentality Library',
      'Access to the Pillar Workspace, Master Calendar, and Member Directory',
      'Preview access to Presenting Team & Encountered Member interfaces',
    ],
  },
  pillar_structure: {
    title: 'Pillar 4: Structure',
    subtitle: 'Zone Board Governance, Finance, Secretariat & Safe Environment',
    rights: [
      'Full access to Finance & P&L ledgers, Secretariat minutes, Safeguarding compliance & Audit Log viewer',
      'Access to the Pillar Workspace, Master Calendar, and Document Library',
      'Preview access to Presenting Team & Encountered Member interfaces',
      'Submit governance proposals and financial reports for ZET review',
    ],
  },
};
