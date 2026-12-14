import type { CommunityProfile, UserRole } from '@/types/communio';
import { getTestRolePreset, type TestRolePresetId } from '@/lib/testing-roles';

export type DialogueVocation = 'couple' | 'religious';

export type CoupleDialogueAspect =
  | 'affection_romance'
  | 'communication_listening'
  | 'faith_sacrament'
  | 'family_parenting'
  | 'forgiveness_healing'
  | 'dreams_future'
  | 'stewardship_finances'
  | 'gratitude_joy';

export type ReligiousDialogueAspect =
  | 'ministry_apostolate'
  | 'rectory_community'
  | 'prayer_life'
  | 'celibacy'
  | 'finances_poverty'
  | 'authority_obedience'
  | 'rest_health'
  | 'scripture_dialogue';

export interface DialogueQuestion {
  id: string;
  vocation: DialogueVocation;
  aspect: CoupleDialogueAspect | ReligiousDialogueAspect;
  question: string;
  /** Marks canonical WWME AO2019 Priest & Religious core prompts. */
  isCanonicalAo2019?: boolean;
}

export const PASTORAL_DQ_DISCLAIMER: Record<DialogueVocation, string> = {
  couple:
    'This generator is simply a tool meant to prompt you to dialogue. Feel free to set this question aside and prioritize dialogue questions that resonate with your couple journey and what is happening between the two of you today.',
  religious:
    'This generator is simply a tool meant to prompt you to dialogue. Feel free to set this question aside and prioritize dialogue questions—or a Scripture passage—that resonate with your priestly/religious journey and your relationships with those closest to you today.',
};

/**
 * Automatically determines whether the signed-in user (or active Testing Role Switcher
 * selection) should receive Priest & Religious Dialogue Questions or Married Couple
 * Dialogue Questions.
 */
export function detectDefaultDialogueVocation(
  profile?: CommunityProfile | null,
  activeRole?: UserRole | null,
  testRolePresetId?: TestRolePresetId | null
): DialogueVocation {
  const preset = getTestRolePreset(testRolePresetId);
  if (preset) {
    return preset.vocation === 'priest' ? 'religious' : 'couple';
  }
  if (activeRole === 'zet_priest' || (activeRole && /priest|clergy|religious/i.test(activeRole))) {
    return 'religious';
  }
  if (activeRole === 'zet_couple') return 'couple';
  if (profile?.entityType === 'clergy_religious') return 'religious';
  if (profile?.religiousTitle || profile?.religiousVocation) return 'religious';
  return 'couple';
}

export const COUPLE_ASPECT_LABELS: Record<CoupleDialogueAspect, string> = {
  affection_romance: 'Affection & Romance',
  communication_listening: 'Communication & Listening',
  faith_sacrament: 'Faith & Sacramental Life',
  family_parenting: 'Family & Parenting',
  forgiveness_healing: 'Forgiveness & Healing',
  dreams_future: 'Dreams & Future Together',
  stewardship_finances: 'Finances & Stewardship',
  gratitude_joy: 'Gratitude & Joy',
};

export const RELIGIOUS_ASPECT_LABELS: Record<ReligiousDialogueAspect, string> = {
  ministry_apostolate: 'Ministry & Apostolate',
  rectory_community: 'Rectory / Community Atmosphere',
  prayer_life: 'Prayer Life',
  celibacy: 'Celibacy',
  finances_poverty: 'Finances & Poverty',
  authority_obedience: 'Authority & Obedience',
  rest_health: 'Rest & Health',
  scripture_dialogue: 'Scripture Dialogue',
};

export const DIALOGUE_QUESTIONS: DialogueQuestion[] = [
  // ======================== MARRIED COUPLES ========================
  // Affection & Romance
  {
    id: 'cq-1',
    vocation: 'couple',
    aspect: 'affection_romance',
    question:
      'What small gesture of affection from you this past week made me feel most cherished, and how does remembering it make me feel right now?',
  },
  {
    id: 'cq-2',
    vocation: 'couple',
    aspect: 'affection_romance',
    question:
      'When I think about how we express tenderness and romance in this season of our marriage, what feelings rise in my heart?',
  },
  {
    id: 'cq-3',
    vocation: 'couple',
    aspect: 'affection_romance',
    question:
      'What is one way I long to be held, affirmed, or romanced by you this week? How do I feel sharing this desire with you?',
  },
  {
    id: 'cq-4',
    vocation: 'couple',
    aspect: 'affection_romance',
    question:
      'When did I last feel most drawn to you emotionally and physically, and what feelings did that closeness awaken in me?',
  },

  // Communication & Listening
  {
    id: 'cq-5',
    vocation: 'couple',
    aspect: 'communication_listening',
    question:
      'When we had a busy or hurried day recently, how did I feel about our communication and my ability to really listen to your heart?',
  },
  {
    id: 'cq-6',
    vocation: 'couple',
    aspect: 'communication_listening',
    question:
      'Is there a feeling I have been holding back because I did not want to burden you? How do I feel putting it into words in our 10/10 today?',
  },
  {
    id: 'cq-7',
    vocation: 'couple',
    aspect: 'communication_listening',
    question:
      'What distracts me most from giving you my undivided presence at home, and how do I feel when I notice that distraction?',
  },
  {
    id: 'cq-8',
    vocation: 'couple',
    aspect: 'communication_listening',
    question:
      'Recall a recent moment when I felt deeply understood by you without judgment. What feelings did that gift of listening bring me?',
  },

  // Faith & Sacramental Life
  {
    id: 'cq-9',
    vocation: 'couple',
    aspect: 'faith_sacrament',
    question:
      'Where have I sensed God loving me through you this week, and how does recognizing His presence in our marriage make me feel?',
  },
  {
    id: 'cq-10',
    vocation: 'couple',
    aspect: 'faith_sacrament',
    question:
      'How do I feel about the way we pray together and share our faith as a sacramental couple right now?',
  },
  {
    id: 'cq-11',
    vocation: 'couple',
    aspect: 'faith_sacrament',
    question:
      'When I look at our wedding vows today, which promise touches my heart most deeply, and what feelings does it stir in me?',
  },
  {
    id: 'cq-12',
    vocation: 'couple',
    aspect: 'faith_sacrament',
    question:
      'How do I feel when we attend Mass or serve our parish community side by side as husband and wife?',
  },

  // Family & Parenting
  {
    id: 'cq-13',
    vocation: 'couple',
    aspect: 'family_parenting',
    question:
      'How do I feel about the balance between caring for our children or extended family and protecting our couple time together?',
  },
  {
    id: 'cq-14',
    vocation: 'couple',
    aspect: 'family_parenting',
    question:
      'What quality in you as a parent or family member makes me feel proud and grateful today?',
  },
  {
    id: 'cq-15',
    vocation: 'couple',
    aspect: 'family_parenting',
    question:
      'When family pressures feel heavy, what feeling do I most need to share with you so we can face it as one?',
  },
  {
    id: 'cq-16',
    vocation: 'couple',
    aspect: 'family_parenting',
    question:
      'What family tradition or simple moment at home brings me the deepest warmth, and how do I feel sharing it with you?',
  },

  // Forgiveness & Healing
  {
    id: 'cq-17',
    vocation: 'couple',
    aspect: 'forgiveness_healing',
    question:
      'Is there a small hurt or misunderstanding between us that still lingers? How do I feel bringing it gently to you for healing?',
  },
  {
    id: 'cq-18',
    vocation: 'couple',
    aspect: 'forgiveness_healing',
    question:
      'When I think of a time you forgave me generously, what feelings of humility, relief, or love well up inside me?',
  },
  {
    id: 'cq-19',
    vocation: 'couple',
    aspect: 'forgiveness_healing',
    question:
      'What makes it hardest for me to say "I am sorry" quickly, and how do I feel when we choose reconciliation over pride?',
  },
  {
    id: 'cq-20',
    vocation: 'couple',
    aspect: 'forgiveness_healing',
    question:
      'How do I feel when I remember that love is a daily decision, especially on days when we are tired or stressed?',
  },

  // Dreams & Future Together
  {
    id: 'cq-21',
    vocation: 'couple',
    aspect: 'dreams_future',
    question:
      'When I imagine us five years from now, what dream for our marriage excites me most, and how do I feel sharing it with you?',
  },
  {
    id: 'cq-22',
    vocation: 'couple',
    aspect: 'dreams_future',
    question:
      'What is one new adventure, retreat, or quiet getaway I would love for us to experience together? How does picturing it make me feel?',
  },
  {
    id: 'cq-23',
    vocation: 'couple',
    aspect: 'dreams_future',
    question:
      'What hope or quiet worry do I carry about the next chapter of our lives together, and how do I feel entrusting it to you and to God?',
  },

  // Finances & Stewardship
  {
    id: 'cq-24',
    vocation: 'couple',
    aspect: 'stewardship_finances',
    question:
      'When we talk about our household finances and priorities, what feelings surface in me—peace, anxiety, trust, or responsibility?',
  },
  {
    id: 'cq-25',
    vocation: 'couple',
    aspect: 'stewardship_finances',
    question:
      'How do I feel about the way we share our time, resources, and generosity with our family, parish, and WWME community?',
  },
  {
    id: 'cq-26',
    vocation: 'couple',
    aspect: 'stewardship_finances',
    question:
      'What financial sacrifice or hard work of yours have I noticed recently, and how does it make me feel toward you?',
  },

  // Gratitude & Joy
  {
    id: 'cq-27',
    vocation: 'couple',
    aspect: 'gratitude_joy',
    question:
      'What is one ordinary thing you did for me this week that I might have taken for granted, and how do I feel thanking you for it today?',
  },
  {
    id: 'cq-28',
    vocation: 'couple',
    aspect: 'gratitude_joy',
    question:
      'When did we last laugh together wholeheartedly, and what feelings does that joyful memory bring back to me?',
  },
  {
    id: 'cq-29',
    vocation: 'couple',
    aspect: 'gratitude_joy',
    question:
      'What about our Original Marriage Encounter Weekend still warms my heart today, and how do I feel about our journey since then?',
  },
  {
    id: 'cq-30',
    vocation: 'couple',
    aspect: 'gratitude_joy',
    question:
      'If I could thank God for three gifts He has given me in you today, which gift moves me most deeply and how do I feel?',
  },

  // ============== PRIESTS & CONSECRATED RELIGIOUS (WWME AO2019) ==============
  // Canonical AO2019 Priest & Religious Questions (1–10)
  {
    id: 'pr-ao-1',
    vocation: 'religious',
    aspect: 'rectory_community',
    isCanonicalAo2019: true,
    question:
      'What do I appreciate most about the people closest to me (those I live with, work with, serve, or my family)? What are my feelings as I write this?',
  },
  {
    id: 'pr-ao-2',
    vocation: 'religious',
    aspect: 'rectory_community',
    isCanonicalAo2019: true,
    question:
      'In what area do I find it most difficult to listen to the people closest to me? What are my feelings about this area?',
  },
  {
    id: 'pr-ao-3',
    vocation: 'religious',
    aspect: 'rectory_community',
    isCanonicalAo2019: true,
    question:
      'Name a time when I experienced openness with persons close to me. How do I feel as I recall that time now?',
  },
  {
    id: 'pr-ao-4',
    vocation: 'religious',
    aspect: 'rectory_community',
    isCanonicalAo2019: true,
    question:
      'What feeling do I have that is most difficult for me to share with the people closest to me because it makes me vulnerable? Describe that feeling in full detail.',
  },
  {
    id: 'pr-ao-5',
    vocation: 'religious',
    aspect: 'ministry_apostolate',
    isCanonicalAo2019: true,
    question:
      'What do I most need to dialogue about today to grow in my relationship with the people closest to me? What are my feelings in this area?',
  },
  {
    id: 'pr-ao-6',
    vocation: 'religious',
    aspect: 'ministry_apostolate',
    isCanonicalAo2019: true,
    question:
      'What, specifically, am I going to do to make my relationship with those closest to me a priority? What attitudes or behaviors do I need to change? How do I feel about my answer?',
  },
  {
    id: 'pr-ao-7',
    vocation: 'religious',
    aspect: 'ministry_apostolate',
    isCanonicalAo2019: true,
    question:
      'What are my hopes and dreams for my relationship with my people / community right now? How do I feel about my answer?',
  },
  {
    id: 'pr-ao-8',
    vocation: 'religious',
    aspect: 'celibacy',
    isCanonicalAo2019: true,
    question:
      'How do I feel about my lifestyle of celibacy and how it calls me to build intimate, responsible relationships with the people I serve?',
  },
  {
    id: 'pr-ao-9',
    vocation: 'religious',
    aspect: 'celibacy',
    isCanonicalAo2019: true,
    question:
      'What "ordained single" attitudes (like keeping people at a distance or staying busy to avoid loneliness) are interfering with my relationships today? How do I feel noticing this?',
  },
  {
    id: 'pr-ao-10',
    vocation: 'religious',
    aspect: 'scripture_dialogue',
    isCanonicalAo2019: true,
    question:
      "Scripture Dialogue Option (when no dialogue partner is available): Read today's Gospel or a favorite passage—what is my strongest feeling as God speaks to me through this Word today?",
  },

  // Additional Priest & Religious Prompts Across Every Reflection Area
  // Ministry & Apostolate
  {
    id: 'pr-min-1',
    vocation: 'religious',
    aspect: 'ministry_apostolate',
    question:
      'In my pastoral accompaniment of the People of God this week, which encounter touched my heart most deeply, and what feelings remain with me?',
  },
  {
    id: 'pr-min-2',
    vocation: 'religious',
    aspect: 'ministry_apostolate',
    question:
      'How do I feel when I walk closely with married couples and families in WWME as co-responsible witnesses of Christ’s love?',
  },

  // Prayer Life
  {
    id: 'pr-pray-1',
    vocation: 'religious',
    aspect: 'prayer_life',
    question:
      'When I hold the people entrusted to me before the Lord in the Eucharist or the Liturgy of the Hours, what feelings fill my heart today?',
  },
  {
    id: 'pr-pray-2',
    vocation: 'religious',
    aspect: 'prayer_life',
    question:
      'How do I feel about the quiet space I protect for personal, unhurried prayer with God amidst my daily ministry?',
  },

  // Celibacy
  {
    id: 'pr-cel-1',
    vocation: 'religious',
    aspect: 'celibacy',
    question:
      'Where have I experienced life-giving, healthy affection and belonging in my celibate vocation recently, and what feelings of gratitude or longing does it stir in me?',
  },

  // Finances & Poverty
  {
    id: 'pr-fin-1',
    vocation: 'religious',
    aspect: 'finances_poverty',
    question:
      'How do I feel about my relationship with material possessions, stewardship, and simplicity of life in my parish or religious community right now?',
  },
  {
    id: 'pr-fin-2',
    vocation: 'religious',
    aspect: 'finances_poverty',
    question:
      'When financial concerns or administrative demands arise in my ministry, what feelings surface in me—trust, anxiety, detachment, or burden?',
  },

  // Authority & Obedience
  {
    id: 'pr-auth-1',
    vocation: 'religious',
    aspect: 'authority_obedience',
    question:
      'How do I feel about the way I exercise pastoral authority—or live obedience with my bishop, superior, and brother priests or sisters—in this season?',
  },
  {
    id: 'pr-auth-2',
    vocation: 'religious',
    aspect: 'authority_obedience',
    question:
      'Recall a recent assignment, pastoral decision, or request that challenged my own plans. What feelings came up for me as I sought to listen and obey in love?',
  },

  // Rest & Health
  {
    id: 'pr-rest-1',
    vocation: 'religious',
    aspect: 'rest_health',
    question:
      'How do I feel about the way I care for my physical rest, emotional renewal, and sabbath day so I can love my people from a full heart rather than exhaustion?',
  },
  {
    id: 'pr-rest-2',
    vocation: 'religious',
    aspect: 'rest_health',
    question:
      'What quiet sign of fatigue or stress is my body or spirit trying to tell me this week? How do I feel acknowledging my need for rest and care?',
  },

  // Scripture Dialogue
  {
    id: 'pr-scr-2',
    vocation: 'religious',
    aspect: 'scripture_dialogue',
    question:
      'In my personal Scripture dialogue today, which word or scene of Jesus with His disciples draws my heart most tenderly, and what feeling do I want to share with Him right now?',
  },
];
