/**
 * Official WWME Prayer Vigil Guide, 24-Hour Vigil Schedule Grid,
 * 5 Prayer Couple Guidelines, and Sunday Salubong Traditions.
 * Static client-side module (zero extra Firestore reads).
 */

export interface VigilGridHourSpec {
  slotHour: string;
  dayLabel: 'Friday Night' | 'Saturday' | 'Sunday';
  timeSlot: string;
  shortLabel: string;
  weekendFlowHint: string;
}

export interface RosaryMysteryDecade {
  number: number;
  title: string;
  marriageCommunityPrompt: string;
}

export interface RosaryMysterySet {
  key: 'joyful' | 'luminous' | 'sorrowful' | 'glorious';
  title: string;
  recommendedDays: string;
  decades: RosaryMysteryDecade[];
}

export const VIGIL_24_HOUR_TEMPLATE: VigilGridHourSpec[] = [
  // Friday Evening (4 hours)
  { slotHour: 'fri-19', dayLabel: 'Friday Night', timeSlot: '7:00 PM – 8:00 PM', shortLabel: '7:00 PM', weekendFlowHint: 'Arrival, Check-in & Welcome Hospitality' },
  { slotHour: 'fri-20', dayLabel: 'Friday Night', timeSlot: '8:00 PM – 9:00 PM', shortLabel: '8:00 PM', weekendFlowHint: 'Opening & Talk 1: Encounter with Self' },
  { slotHour: 'fri-21', dayLabel: 'Friday Night', timeSlot: '9:00 PM – 10:00 PM', shortLabel: '9:00 PM', weekendFlowHint: 'Talk 2: Exploration of Our Relationship' },
  { slotHour: 'fri-22', dayLabel: 'Friday Night', timeSlot: '10:00 PM – 11:00 PM', shortLabel: '10:00 PM', weekendFlowHint: 'Night Dialogue & Restful Hearts' },

  // Saturday (14 hours covering overnight vigil through candlelight)
  { slotHour: 'sat-00', dayLabel: 'Saturday', timeSlot: '12:00 AM – 2:00 AM', shortLabel: '12:00 AM', weekendFlowHint: 'Overnight Watch · Quiet Peace' },
  { slotHour: 'sat-02', dayLabel: 'Saturday', timeSlot: '2:00 AM – 4:00 AM', shortLabel: '2:00 AM', weekendFlowHint: 'Overnight Watch · Dawn of Grace' },
  { slotHour: 'sat-04', dayLabel: 'Saturday', timeSlot: '4:00 AM – 6:00 AM', shortLabel: '4:00 AM', weekendFlowHint: 'Early Watch · Awakening of Hearts' },
  { slotHour: 'sat-06', dayLabel: 'Saturday', timeSlot: '6:00 AM – 7:00 AM', shortLabel: '6:00 AM', weekendFlowHint: 'Morning Offering for Couples & Priests' },
  { slotHour: 'sat-08', dayLabel: 'Saturday', timeSlot: '8:00 AM – 9:00 AM', shortLabel: '8:00 AM', weekendFlowHint: 'Morning Prayer & Breakfast' },
  { slotHour: 'sat-09', dayLabel: 'Saturday', timeSlot: '9:00 AM – 10:00 AM', shortLabel: '9:00 AM', weekendFlowHint: 'Talk 3: Marriage & Priesthood in Today’s World' },
  { slotHour: 'sat-10', dayLabel: 'Saturday', timeSlot: '10:00 AM – 11:00 AM', shortLabel: '10:00 AM', weekendFlowHint: 'Talk 4: Feelings & Writing in Love' },
  { slotHour: 'sat-11', dayLabel: 'Saturday', timeSlot: '11:00 AM – 12:00 PM', shortLabel: '11:00 AM', weekendFlowHint: 'Talk 5: Dialogue · Deep Listening' },
  { slotHour: 'sat-13', dayLabel: 'Saturday', timeSlot: '1:00 PM – 2:00 PM', shortLabel: '1:00 PM', weekendFlowHint: 'Talk 6: God’s Plan for Our Vocation' },
  { slotHour: 'sat-14', dayLabel: 'Saturday', timeSlot: '2:00 PM – 3:00 PM', shortLabel: '2:00 PM', weekendFlowHint: 'Talk 7: Healing & Forgiveness' },
  { slotHour: 'sat-16', dayLabel: 'Saturday', timeSlot: '4:00 PM – 5:00 PM', shortLabel: '4:00 PM', weekendFlowHint: 'Reconciliation & Tender Mercy' },
  { slotHour: 'sat-18', dayLabel: 'Saturday', timeSlot: '6:00 PM – 7:00 PM', shortLabel: '6:00 PM', weekendFlowHint: 'Talk 8: Loving & Responsible Intimacy' },
  { slotHour: 'sat-20', dayLabel: 'Saturday', timeSlot: '8:00 PM – 9:00 PM', shortLabel: '8:00 PM', weekendFlowHint: '90-Minute Extended Love Letter Dialogue' },
  { slotHour: 'sat-21', dayLabel: 'Saturday', timeSlot: '9:00 PM – 10:00 PM', shortLabel: '9:00 PM', weekendFlowHint: 'Saturday Candlelight & Love Letters' },

  // Sunday (6 hours through Closing Mass & Salubong)
  { slotHour: 'sun-08', dayLabel: 'Sunday', timeSlot: '8:00 AM – 9:00 AM', shortLabel: '8:00 AM', weekendFlowHint: 'Talk 9: Sacramental Love & Grace' },
  { slotHour: 'sun-09', dayLabel: 'Sunday', timeSlot: '9:00 AM – 10:00 AM', shortLabel: '9:00 AM', weekendFlowHint: 'Talk 10: Continuing Our Dialogue at Home' },
  { slotHour: 'sun-10', dayLabel: 'Sunday', timeSlot: '10:00 AM – 11:00 AM', shortLabel: '10:00 AM', weekendFlowHint: 'Talk 11: Growing in Love & Community' },
  { slotHour: 'sun-12', dayLabel: 'Sunday', timeSlot: '12:00 PM – 1:00 PM', shortLabel: '12:00 PM', weekendFlowHint: 'Opening Sunday Love Letters (Palanca)' },
  { slotHour: 'sun-14', dayLabel: 'Sunday', timeSlot: '2:00 PM – 3:00 PM', shortLabel: '2:00 PM', weekendFlowHint: 'Talk 12: Sharing the Vision & Renewal of Vows' },
  { slotHour: 'sun-15', dayLabel: 'Sunday', timeSlot: '3:00 PM – 4:00 PM', shortLabel: '3:00 PM', weekendFlowHint: 'Closing Mass & Grand Salubong Welcome' },
];

export const PRAYER_VIGIL_SCRIPTURE = [
  {
    reference: 'Genesis 2:18',
    verse: '“The LORD God said: It is not good for the man to be alone. I will make a helper suited to him.”',
    reflection:
      'God designed our hearts for tender companionship, never for isolation. As we keep watch in prayer, we ask the Lord to soften every defensive wall so each husband and wife—and each priest or religious—experiences the joy of being deeply known and cherished.',
  },
  {
    reference: 'Genesis 2:24',
    verse: '“That is why a man leaves his father and mother and clings to his wife, and the two of them become one body.”',
    reflection:
      'In every Weekend, God renews His sacred covenant of oneness. Offer this hour so the couples attending may rediscover their decision to cling to one another in daily dialogue, and so our priests and religious may feel united with the Church they shepherd.',
  },
];

export const ROSARY_MYSTERY_SETS: RosaryMysterySet[] = [
  {
    key: 'joyful',
    title: 'Joyful Mysteries',
    recommendedDays: 'Monday & Saturday',
    decades: [
      {
        number: 1,
        title: 'The Annunciation',
        marriageCommunityPrompt:
          'Pray that every attending couple, priest, and religious may say a trusting “yes” to God’s gentle invitation to open their hearts this Weekend.',
      },
      {
        number: 2,
        title: 'The Visitation',
        marriageCommunityPrompt:
          'Lift up the Presenting Team couples and priest as they travel in joyful service to bring Christ’s living love into the conference room.',
      },
      {
        number: 3,
        title: 'The Nativity of Our Lord',
        marriageCommunityPrompt:
          'Pray for a rebirth of tenderness, wonder, and fresh beginnings in every marriage and vocation present on the Weekend.',
      },
      {
        number: 4,
        title: 'The Presentation in the Temple',
        marriageCommunityPrompt:
          'Offer all families, children, and parishes left at home so couples may rest peacefully in God’s providence throughout the 44 hours.',
      },
      {
        number: 5,
        title: 'The Finding of Jesus in the Temple',
        marriageCommunityPrompt:
          'Pray for couples who have felt distant or hurried in daily life, that they may find one another—and Jesus—anew in quiet dialogue.',
      },
    ],
  },
  {
    key: 'luminous',
    title: 'Luminous Mysteries',
    recommendedDays: 'Thursday',
    decades: [
      {
        number: 1,
        title: 'The Baptism of Jesus in the Jordan',
        marriageCommunityPrompt:
          'Ask the Father to speak “You are my beloved” over each husband, wife, priest, and religious so they know their deep worth before God.',
      },
      {
        number: 2,
        title: 'The Wedding Feast at Cana',
        marriageCommunityPrompt:
          'Ask Mary to intercede whenever the wine of romance, energy, or hope has run low—that Christ may pour out abundant new wine over their marriage.',
      },
      {
        number: 3,
        title: 'The Proclamation of the Kingdom',
        marriageCommunityPrompt:
          'Pray that every talk shared by the Presenting Team rings with honesty, humility, and the transforming Good News of sacramental love.',
      },
      {
        number: 4,
        title: 'The Transfiguration',
        marriageCommunityPrompt:
          'Lift up the quiet writing and 10/10 dialogue moments—that spouses may see the hidden beauty and goodness shining in one another.',
      },
      {
        number: 5,
        title: 'The Institution of the Eucharist',
        marriageCommunityPrompt:
          'Pray for Sunday’s Closing Mass and Renewal of Vows, that every couple and priest may become a living sign of Christ’s self-giving love.',
      },
    ],
  },
  {
    key: 'sorrowful',
    title: 'Sorrowful Mysteries',
    recommendedDays: 'Tuesday & Friday',
    decades: [
      {
        number: 1,
        title: 'The Agony in the Garden',
        marriageCommunityPrompt:
          'Hold close any couple arriving with quiet fears, exhaustion, or unspoken hurts, asking Jesus to sit beside them with courage and peace.',
      },
      {
        number: 2,
        title: 'The Scourging at the Pillar',
        marriageCommunityPrompt:
          'Pray for gentle healing of past wounds, misunderstandings, or harsh words, and for the grace to choose compassion over self-protection.',
      },
      {
        number: 3,
        title: 'The Crowning with Thorns',
        marriageCommunityPrompt:
          'Ask the Lord to remove masks of pride, perfectionism, or comparison so every participant feels completely safe to be real and vulnerable.',
      },
      {
        number: 4,
        title: 'The Carrying of the Cross',
        marriageCommunityPrompt:
          'Offer our small daily sacrifices in solidarity with couples carrying heavy financial, health, or family burdens right now.',
      },
      {
        number: 5,
        title: 'The Crucifixion and Death of Jesus',
        marriageCommunityPrompt:
          'Thank Jesus for loving us completely, and pray that forgiveness and reconciliation flow freely during Saturday’s healing and dialogue blocks.',
      },
    ],
  },
  {
    key: 'glorious',
    title: 'Glorious Mysteries',
    recommendedDays: 'Wednesday & Sunday',
    decades: [
      {
        number: 1,
        title: 'The Resurrection',
        marriageCommunityPrompt:
          'Rejoice in God’s power to make all things new—praying that every couple leaves Sunday afternoon with resurrected joy and hope.',
      },
      {
        number: 2,
        title: 'The Ascension',
        marriageCommunityPrompt:
          'Pray that the newly encountered couples and priests carry the gift of 10/10 dialogue back into their homes, parishes, and workplaces.',
      },
      {
        number: 3,
        title: 'The Descent of the Holy Spirit',
        marriageCommunityPrompt:
          'Invoke the Holy Spirit upon our Love Circles, Prayer Couples, and Community Pillar so every graduate finds a warm, lasting home in WWME.',
      },
      {
        number: 4,
        title: 'The Assumption of Mary',
        marriageCommunityPrompt:
          'Entrust our Diocese of Parañaque WWME community and its families to Mary’s maternal care, keeping our hearts faithful and united.',
      },
      {
        number: 5,
        title: 'The Coronation of Mary',
        marriageCommunityPrompt:
          'Celebrate our Sunday Salubong family and pray that through renewed marriages and priesthood, “there’s a new world somewhere” begins right here.',
      },
    ],
  },
];

export const PRAYER_VIGIL_DIALOGUE_QUESTION = {
  couple: 'How do I feel praying for the couples attending the WME Weekend?',
  religious:
    'How do I feel praying for the couples, priests, and Presenting Team attending the WME Weekend?',
};

export const PRAYER_VIGIL_CLOSING_PRAYER = {
  hailHolyQueen:
    'Hail, holy Queen, Mother of mercy, our life, our sweetness, and our hope. To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us, and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary.',
  versicle: 'Pray for us, O holy Mother of God.',
  response: 'That we may be made worthy of the promises of Christ.',
  closingCollect:
    'Lord Jesus Christ, You have promised to be present wherever two or three gather in Your name. Pour out Your Holy Spirit upon the couples, priests, religious, and Presenting Team of this Worldwide Marriage Encounter Weekend. Open their ears to listen with tenderness, open their hearts to forgive and love without reserve, and surround them with the quiet strength of our community’s prayers. Through Christ our Lord. Amen.',
};

export const FIVE_PRAYER_COUPLE_GUIDELINES = [
  {
    number: 1,
    title: 'Pray Intentionally Together',
    detail:
      'Lift up your matched couple or priest by name each day leading into and throughout the Weekend—even a simple two-minute prayer together works wonders.',
  },
  {
    number: 2,
    title: 'Align with the Weekend Flow',
    detail:
      'Pause briefly during key Friday night, Saturday writing & 90-minute dialogue blocks, and Sunday morning Renewal of Vows to hold them in quiet peace.',
  },
  {
    number: 3,
    title: 'Offer Small Daily Sacrifices',
    detail:
      'Quietly offer ordinary moments—a skipped treat, patient listening, a small inconvenience—as loving palanca for their open hearts.',
  },
  {
    number: 4,
    title: 'Dialogue on Your Role',
    detail:
      'Use your own daily 10/10 dialogue to reflect on how it feels to pay forward the gift of your Original Weekend as a companion couple.',
  },
  {
    number: 5,
    title: 'Write a Sunday Love Letter',
    detail:
      'Share a warm, encouraging letter welcoming them into the WWME family—submit in-app or deliver handwritten/printed to Pillar 1 by Friday night.',
  },
];

export const SALUBONG_TRADITIONS = [
  {
    title: 'Passing the Lighted Vigil Candle',
    detail:
      'We carry the lighted vigil candle symbolizing the prayers kept alive all weekend and pass its warmth to our newly encountered brothers and sisters.',
  },
  {
    title: 'Singing “There’s a New World Somewhere”',
    detail:
      'Our community greets the graduates in joyful song as they walk out from Closing Mass into the embrace of the Diocese of Parañaque WWME family.',
  },
  {
    title: 'Observing the “No Sharing” Rule',
    detail:
      'To keep Salubong brief, peaceful, and joyful—and to honor the intimacy of their Weekend—we greet with hugs and smiles without asking them to recount talks or private dialogue.',
  },
];
