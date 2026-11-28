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
  | 'shepherding_accompaniment'
  | 'listening_to_flock'
  | 'prayer_spiritual_intimacy'
  | 'parish_community'
  | 'mercy_healing'
  | 'vocation_joy';

export interface DialogueQuestion {
  id: string;
  vocation: DialogueVocation;
  aspect: CoupleDialogueAspect | ReligiousDialogueAspect;
  question: string;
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
  shepherding_accompaniment: 'Shepherding & Accompaniment',
  listening_to_flock: 'Listening to the Flock',
  prayer_spiritual_intimacy: 'Prayer & Spiritual Intimacy',
  parish_community: 'Parish Community & Fellowship',
  mercy_healing: 'Mercy, Healing & Reconciliation',
  vocation_joy: 'Joy & Fidelity in Vocation',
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

  // ============== PRIESTS & CONSECRATED RELIGIOUS (PEOPLE OF GOD) ==============
  // Shepherding & Accompaniment
  {
    id: 'rq-1',
    vocation: 'religious',
    aspect: 'shepherding_accompaniment',
    question:
      'In my pastoral accompaniment of the People of God this week, which encounter touched my heart most deeply, and what feelings remain with me?',
  },
  {
    id: 'rq-2',
    vocation: 'religious',
    aspect: 'shepherding_accompaniment',
    question:
      'When I feel stretched thin by the many needs of my parish or apostolate, what feelings arise in me as I shepherd the flock?',
  },
  {
    id: 'rq-3',
    vocation: 'religious',
    aspect: 'shepherding_accompaniment',
    question:
      'How do I feel when I walk closely with married couples and families through both their joys and their struggles?',
  },

  // Listening to the Flock
  {
    id: 'rq-4',
    vocation: 'religious',
    aspect: 'listening_to_flock',
    question:
      'Recall a recent conversation where a parishioner or community member opened their heart to me. How did I feel listening deeply to them?',
  },
  {
    id: 'rq-5',
    vocation: 'religious',
    aspect: 'listening_to_flock',
    question:
      'When the People of God share honest feedback or unspoken pain with me, what feelings stir within me—defensiveness, compassion, or humility?',
  },
  {
    id: 'rq-6',
    vocation: 'religious',
    aspect: 'listening_to_flock',
    question:
      'How do I feel about allowing the People of God to know my own humanity, gratitude, and need for their prayers?',
  },

  // Prayer & Spiritual Intimacy
  {
    id: 'rq-7',
    vocation: 'religious',
    aspect: 'prayer_spiritual_intimacy',
    question:
      'When I hold the People of God before the Lord in the Eucharist or Liturgy of the Hours, what feelings fill my heart today?',
  },
  {
    id: 'rq-8',
    vocation: 'religious',
    aspect: 'prayer_spiritual_intimacy',
    question:
      'Where have I experienced Christ loving me through the faith and kindness of the lay faithful this week? How does that make me feel?',
  },
  {
    id: 'rq-9',
    vocation: 'religious',
    aspect: 'prayer_spiritual_intimacy',
    question:
      'How do I feel about the quiet space I protect for personal prayer with God amidst my active ministry to His people?',
  },

  // Parish Community & Fellowship
  {
    id: 'rq-10',
    vocation: 'religious',
    aspect: 'parish_community',
    question:
      'What moment of fellowship with my parish or religious community recently made me feel truly at home, and what feelings did it awaken?',
  },
  {
    id: 'rq-11',
    vocation: 'religious',
    aspect: 'parish_community',
    question:
      'How do I feel about collaborating side by side with married couples in WWME as co-responsible witnesses of the Church?',
  },
  {
    id: 'rq-12',
    vocation: 'religious',
    aspect: 'parish_community',
    question:
      'When I feel moments of loneliness in ministry, how do I feel reaching out to my community, brother priests, or sisters for companionship?',
  },

  // Mercy, Healing & Reconciliation
  {
    id: 'rq-13',
    vocation: 'religious',
    aspect: 'mercy_healing',
    question:
      'When I witness God’s mercy healing a wounded family or soul among the People of God, what feelings move through my heart?',
  },
  {
    id: 'rq-14',
    vocation: 'religious',
    aspect: 'mercy_healing',
    question:
      'Is there a difficult pastoral relationship or misunderstanding in my community that weighs on me? How do I feel entrusting it to God’s mercy?',
  },
  {
    id: 'rq-15',
    vocation: 'religious',
    aspect: 'mercy_healing',
    question:
      'How do I feel when I extend patience and tenderness to those who feel distant from the Church?',
  },

  // Joy & Fidelity in Vocation
  {
    id: 'rq-16',
    vocation: 'religious',
    aspect: 'vocation_joy',
    question:
      'When I remember the day of my ordination or religious profession, what feelings of joy, awe, or renewed fidelity rise in me today?',
  },
  {
    id: 'rq-17',
    vocation: 'religious',
    aspect: 'vocation_joy',
    question:
      'What simple sign of love or appreciation from the People of God recently reminded me why I said "yes" to God’s call? How did it make me feel?',
  },
  {
    id: 'rq-18',
    vocation: 'religious',
    aspect: 'vocation_joy',
    question:
      'How do I feel about the way Holy Orders / Consecrated Life and Holy Matrimony strengthen one another in our Diocese of Parañaque community?',
  },
];
