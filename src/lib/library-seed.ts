import type {
  EnrichmentSubCategory,
  LibraryDocument,
  WeekendTalkSet,
} from '@/types/communio';

export const ENRICHMENT_FILTER_CHIPS: Array<'All' | EnrichmentSubCategory> = [
  'All',
  'LCDJ Modules',
  'Anniversary Talks',
  'Dialogue Refreshers',
  'Liturgical Guides',
];

export const TARGET_SET_LABELS: Record<WeekendTalkSet, string> = {
  all: 'Community-Wide / Love Circle (LCDJ)',
  set_1: 'Set 1 Presenting Couple',
  set_2: 'Set 2 Presenting Couple',
  set_3: 'Set 3 (Mentor Team)',
  presenting_priest: 'Team Priest / Spiritual Director',
  coordinating_couple: 'Coordinating Couple & Community',
};

/**
 * Extracts the Google Doc/Drive ID from standard docs.google.com or drive.google.com URLs.
 */
export function extractGoogleDocId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Match /document/d/<ID>, /presentation/d/<ID>, /spreadsheets/d/<ID>, /file/d/<ID>
  const pathMatch = trimmed.match(/\/(?:document|presentation|spreadsheets|file)\/d\/([a-zA-Z0-9_-]{8,})/);
  if (pathMatch?.[1]) return pathMatch[1];

  // Match ?id=<ID>
  const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{8,})/);
  if (queryMatch?.[1]) return queryMatch[1];

  return null;
}

/**
 * Validates that a URL points to Google Docs / Drive.
 */
export function isValidGoogleDocsUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      (host === 'docs.google.com' || host === 'drive.google.com') &&
      Boolean(extractGoogleDocId(url))
    );
  } catch {
    return false;
  }
}

/**
 * Builds the distraction-free Google Docs embed preview URL.
 */
export function buildGoogleDocEmbedUrl(url: string, docId?: string): string {
  const id = docId || extractGoogleDocId(url);
  if (!id) return url;
  if (url.includes('/presentation/d/')) {
    return `https://docs.google.com/presentation/d/${id}/preview`;
  }
  if (url.includes('/spreadsheets/d/')) {
    return `https://docs.google.com/spreadsheets/d/${id}/preview`;
  }
  if (url.includes('drive.google.com/file/d/')) {
    return `https://drive.google.com/file/d/${id}/preview`;
  }
  return `https://docs.google.com/document/d/${id}/preview`;
}

/**
 * Builds a one-click PDF export URL for Google Docs when no custom backup link is provided.
 */
export function buildGoogleDocExportUrl(
  url: string,
  format: 'pdf' | 'docx' = 'pdf',
  docId?: string
): string {
  const id = docId || extractGoogleDocId(url);
  if (!id) return url;
  return `https://docs.google.com/document/d/${id}/export?format=${format}`;
}

export const SEED_LIBRARY_DOCUMENTS: LibraryDocument[] = [
  // =========================================================================
  // TIER 1: COMMUNITY ENRICHMENT LIBRARY (Board-Wide Collaboration)
  // =========================================================================
  {
    id: 'lib-enr-1',
    category: 'enrichment_module',
    subCategory: 'LCDJ Modules',
    title: 'Gifted to Give — LCDJ Enrichment Module',
    targetSet: 'all',
    versionLabel: '2025 LCDJ Approved',
    description:
      'Love Circle Deepen Joint (LCDJ) outline exploring generosity, stewardship, and living our sacramental gifts in the Diocese of Parañaque parish community.',
    googleDocUrl: 'https://docs.google.com/document/d/1DOP_LCDJ_GiftedToGive_2025/edit',
    googleDocId: '1DOP_LCDJ_GiftedToGive_2025',
    downloadBackupUrl: 'https://docs.google.com/document/d/1DOP_LCDJ_GiftedToGive_2025/export?format=pdf',
    createdBy: 'Manny & Tessie',
    updatedAt: '2026-11-18',
  },
  {
    id: 'lib-enr-2',
    category: 'enrichment_module',
    subCategory: 'Anniversary Talks',
    title: '50th Anniversary Golden Jubilee Module 1: Remembering Our First Love',
    targetSet: 'all',
    versionLabel: 'Golden Jubilee 2026',
    description:
      'Commemorative enrichment session celebrating 50 years of WWME Philippines with couple dialogue questions, gratitude journaling, and parish sharing.',
    googleDocUrl: 'https://docs.google.com/document/d/1DOP_50thAnniv_Mod01_FirstLove/edit',
    googleDocId: '1DOP_50thAnniv_Mod01_FirstLove',
    downloadBackupUrl: 'https://docs.google.com/document/d/1DOP_50thAnniv_Mod01_FirstLove/export?format=pdf',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-11-22',
  },
  {
    id: 'lib-enr-3',
    category: 'enrichment_module',
    subCategory: 'Dialogue Refreshers',
    title: '10/10 Daily Dialogue Refresher & Feelings Vocabulary Guide',
    targetSet: 'all',
    versionLabel: 'Ver 2024.11',
    description:
      'Practical refresher for Love Circles on writing feelings-focused love letters, avoiding judgment traps, and protecting daily 10/10 couple time.',
    googleDocUrl: 'https://docs.google.com/document/d/1DOP_Dialogue_1010_Refresher/edit',
    googleDocId: '1DOP_Dialogue_1010_Refresher',
    createdBy: 'Dado & Cory',
    updatedAt: '2026-10-30',
  },
  {
    id: 'lib-enr-4',
    category: 'enrichment_module',
    subCategory: 'Liturgical Guides',
    title: 'Renewal of Matrimonial Vows & Eucharistic Liturgy Guide',
    targetSet: 'presenting_priest',
    versionLabel: 'DOP Liturgy 2026',
    description:
      'Liturgical booklet, Sunday readings, prayers of the faithful, and renewal of vows rite for World Marriage Day and Weekend Closing Masses.',
    googleDocUrl: 'https://docs.google.com/document/d/1DOP_Liturgy_RenewalOfVows/edit',
    googleDocId: '1DOP_Liturgy_RenewalOfVows',
    createdBy: 'Msgr. Rolly',
    updatedAt: '2026-11-12',
  },
  {
    id: 'lib-enr-5',
    category: 'enrichment_module',
    subCategory: 'LCDJ Modules',
    title: 'Navigating Empty Nest & Seasons of Grace — LCDJ Module 7',
    targetSet: 'all',
    versionLabel: '2025.09 LCDJ Update',
    description:
      'Couple reflection outline for seasoned married couples transitioning into new life chapters, grandparenting, and renewed ministry.',
    googleDocUrl: 'https://docs.google.com/document/d/1DOP_LCDJ_Mod07_SeasonsGrace/edit',
    googleDocId: '1DOP_LCDJ_Mod07_SeasonsGrace',
    createdBy: 'Manny & Tessie',
    updatedAt: '2026-11-05',
  },
  {
    id: 'lib-enr-6',
    category: 'enrichment_module',
    subCategory: 'Anniversary Talks',
    title: 'World Marriage Day Parish Recollection & Couple Testimony Deck',
    targetSet: 'coordinating_couple',
    versionLabel: 'WMD 2026 Final',
    description:
      'Complete parish recollection script, presentation cues, and couple testimony outline for February World Marriage Day celebrations.',
    googleDocUrl: 'https://docs.google.com/document/d/1DOP_WMD_ParishRecollection_2026/edit',
    googleDocId: '1DOP_WMD_ParishRecollection_2026',
    createdBy: 'Bong & Marites',
    updatedAt: '2026-11-20',
  },

  // =========================================================================
  // TIER 2: WEEKEND MENTALITY & OUTLINE VAULT (ZET EXCLUSIVE - AO2019)
  // =========================================================================
  {
    id: 'lib-wk-1',
    category: 'weekend_talk_mentality',
    title: 'Talk 01: Encounter with Self (Introduction & Expectations)',
    talkNumber: 1,
    targetSet: 'set_1',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Official AO2019 mentality & outline establishing a safe, non-judgmental Weekend atmosphere and inviting couples into honest self-awareness.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk01_EncounterSelf/edit',
    googleDocId: '1AO2019_Talk01_EncounterSelf',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-2',
    category: 'weekend_talk_mentality',
    title: 'Talk 02: Exploration of Our Relationship',
    talkNumber: 2,
    targetSet: 'set_2',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Guides candidate couples to honestly look at the current state of their marriage, daily routines, and longing for deeper closeness.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk02_ExplorationRel/edit',
    googleDocId: '1AO2019_Talk02_ExplorationRel',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-3',
    category: 'weekend_talk_mentality',
    title: "Talk 03: Marriage in Today's World & Masks",
    talkNumber: 3,
    targetSet: 'set_3',
    versionLabel: 'AO2019 Final Approved',
    description:
      "Unpacks societal pressures, hidden masks, and disillusionment while affirming God's vision for covenant love.",
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk03_MarriageWorld/edit',
    googleDocId: '1AO2019_Talk03_MarriageWorld',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-4',
    category: 'weekend_talk_mentality',
    title: 'Talk 04: Feelings & Understanding Our Emotions',
    talkNumber: 4,
    targetSet: 'set_1',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Core mentality on distinguishing feelings from thoughts/judgments so spouses can share their inner hearts openly.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk04_Feelings/edit',
    googleDocId: '1AO2019_Talk04_Feelings',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-5',
    category: 'weekend_talk_mentality',
    title: 'Talk 05: Dialogue Technique (10/10 Letter Writing & Sharing)',
    talkNumber: 5,
    targetSet: 'set_2',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Step-by-step mentality for introducing the 10/10 dialogue tool, notebook reflection, and loving spoken exchange.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk05_DialogueTech/edit',
    googleDocId: '1AO2019_Talk05_DialogueTech',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-6',
    category: 'weekend_talk_mentality',
    title: 'Talk 06: Listening & Openness in Communication',
    talkNumber: 6,
    targetSet: 'set_3',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Focuses on active, empathetic listening without defensiveness or problem-solving during couple dialogue.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk06_Listening/edit',
    googleDocId: '1AO2019_Talk06_Listening',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-7',
    category: 'weekend_talk_mentality',
    title: "Talk 07: God's Desire for Us & Sacramental Grace",
    talkNumber: 7,
    targetSet: 'presenting_priest',
    versionLabel: 'AO2019 Final Approved',
    description:
      "Priestly mentality revealing God's intimate desire for each couple and how sacramental grace strengthens matrimony.",
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk07_GodsDesire/edit',
    googleDocId: '1AO2019_Talk07_GodsDesire',
    createdBy: 'Msgr. Rolly',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-8',
    category: 'weekend_talk_mentality',
    title: 'Talk 08: Reconciliation, Forgiveness & Healing',
    talkNumber: 8,
    targetSet: 'set_1',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Gentle, healing mentality guiding couples to ask for and extend forgiveness, releasing past hurts in Christ.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk08_Reconciliation/edit',
    googleDocId: '1AO2019_Talk08_Reconciliation',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-9',
    category: 'weekend_talk_mentality',
    title: 'Talk 09: Intimacy & Sacramental Sexuality',
    talkNumber: 9,
    targetSet: 'set_2',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Celebrates married intimacy and sexuality as a sacred gift of total self-giving and emotional closeness.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk09_Intimacy/edit',
    googleDocId: '1AO2019_Talk09_Intimacy',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-10',
    category: 'weekend_talk_mentality',
    title: 'Talk 10: Sacramental Marriage & The Church',
    talkNumber: 10,
    targetSet: 'presenting_priest',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Connects the domestic church of marriage and Holy Orders to the wider mission of the Catholic Church.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk10_SacramentChurch/edit',
    googleDocId: '1AO2019_Talk10_SacramentChurch',
    createdBy: 'Msgr. Rolly',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-11',
    category: 'weekend_talk_mentality',
    title: 'Talk 11: Living the Sacrament Daily (90/90 Couple Dialogue)',
    talkNumber: 11,
    targetSet: 'set_3',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Prepares couples for the 90/90 dialogue and making a lifelong decision to love in everyday family life.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk11_LivingSacrament/edit',
    googleDocId: '1AO2019_Talk11_LivingSacrament',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
  {
    id: 'lib-wk-12',
    category: 'weekend_talk_mentality',
    title: 'Talk 12: Continuing the Journey (Love Circles & Community)',
    talkNumber: 12,
    targetSet: 'coordinating_couple',
    versionLabel: 'AO2019 Final Approved',
    description:
      'Invites newly encountered couples into Love Circles, 4th-Night reunions, and the ongoing WWME Philippines community.',
    googleDocUrl: 'https://docs.google.com/document/d/1AO2019_Talk12_ContinuingJourney/edit',
    googleDocId: '1AO2019_Talk12_ContinuingJourney',
    createdBy: 'Jonathan & Eden',
    updatedAt: '2026-09-15',
  },
];
