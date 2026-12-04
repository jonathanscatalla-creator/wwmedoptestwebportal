import type { DialogueQuestion } from '@/lib/dialogue-questions';
import type { SupportedDialect } from '@/types/communio';

/**
 * Reserved canonical WWME lexicon that must NEVER be translated
 * regardless of the user's selected dialect.
 */
export const WWME_UNTRANSLATABLE_LEXICON = [
  'Weekend',
  'Dialogue',
  '10/10',
  'Love Letter',
  'Love Circle',
  'WEDS',
  'Salubong',
  'Deeper Weekend',
  'Married singles lifestyle',
  'HDIF',
  'WAMF',
] as const;

export interface DialectMeta {
  code: SupportedDialect;
  label: string;
  shortLabel: string;
  regionHint: string;
}

/**
 * Extensible dialect registry — structured so official global languages
 * (Spanish, French, Korean, Portuguese, Italian) can be added cleanly later.
 */
export const SUPPORTED_DIALECTS: DialectMeta[] = [
  { code: 'english', label: 'English', shortLabel: 'EN', regionHint: 'Default' },
  { code: 'taglish', label: 'Taglish', shortLabel: 'TAG', regionHint: 'Filipino / English' },
  { code: 'cebuano', label: 'Cebuano', shortLabel: 'CEB', regionHint: 'Visayas & Mindanao' },
  { code: 'hiligaynon', label: 'Hiligaynon', shortLabel: 'HIL', regionHint: 'Ilonggo / Western Visayas' },
  { code: 'bikol', label: 'Bikol', shortLabel: 'BIK', regionHint: 'Bicol Region' },
];

export interface DialectCopy {
  // Mission Dashboard — "Give a Weekend" (Presenting Teams & Priests)
  giveWeekendTitle: string;
  giveWeekendSubtitle: string;
  giveWeekendBannerLead: (name: string) => string;
  expressAvailabilityCta: string;
  availabilitySentBadge: string;
  upcomingZoneWeekendsLabel: string;
  rookieAffirmationsLabel: string;

  // Mission Dashboard — "Invite a Couple or Priest" (Community Members)
  inviteTitle: string;
  inviteSubtitle: string;
  referToPillar1Cta: string;
  copyInviteLinkCta: string;
  inviteLinkCopiedCta: string;
  upcomingInviteWeekendsLabel: string;
  myInvitedCandidatesLabel: string;
  openCommunityCalendarCta: string;

  // 10/10 Daily Dialogue Question Generator
  dqHeading: string;
  dqSubtitle: string;
  dqNewQuestionCta: string;
  dqCopyQuestionCta: string;
  dqCopiedCta: string;
  dqStartWriteTimer: string;
  dqStartDialogueTimer: string;
  dqPrivacyNote: string;

  // Profile & Header
  dialectPickerLabel: string;
  preferredDialectHeading: string;
  preferredDialectHelper: string;
}

const DICTIONARY: Record<SupportedDialect, DialectCopy> = {
  english: {
    giveWeekendTitle: 'give a Weekend',
    giveWeekendSubtitle: 'Renew the Church with your sacramental witness.',
    giveWeekendBannerLead: (name) => `Dearest ${name}, your sacrament is a gift to the Church!`,
    expressAvailabilityCta: 'Express Availability to Present',
    availabilitySentBadge: '✓ Availability Sent',
    upcomingZoneWeekendsLabel: 'Upcoming Zone Weekends — express availability',
    rookieAffirmationsLabel: 'Rookie Badges & Admin Affirmations',

    inviteTitle: 'invite a couple or priest',
    inviteSubtitle: 'Who will you share this gift of love with?',
    referToPillar1Cta: 'Refer a couple or priest to Pillar 1',
    copyInviteLinkCta: 'Copy invite link',
    inviteLinkCopiedCta: 'Invite link copied!',
    upcomingInviteWeekendsLabel: 'Upcoming Weekends to invite friends & clergy',
    myInvitedCandidatesLabel: 'My invited candidates',
    openCommunityCalendarCta: 'Open community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Take 10 minutes to write your Love Letter and 10 minutes to share your feelings.',
    dqNewQuestionCta: 'Another question',
    dqCopyQuestionCta: 'Copy question',
    dqCopiedCta: 'Copied!',
    dqStartWriteTimer: 'Start 10m Write',
    dqStartDialogueTimer: 'Start 10m Dialogue',
    dqPrivacyNote: 'Sacred Conjugal Boundary: your Love Letter is never saved or transmitted.',

    dialectPickerLabel: 'Dialect',
    preferredDialectHeading: 'Preferred conversational dialect',
    preferredDialectHelper:
      'Your dashboard and daily 10/10 Dialogue questions will warmly greet you in this dialect while preserving canonical WWME terms.',
  },

  taglish: {
    giveWeekendTitle: 'give a Weekend',
    giveWeekendSubtitle: 'I-share natin ang biyaya ng sacrament sa ating community.',
    giveWeekendBannerLead: (name) =>
      `Dearest ${name}, malaking regalo ang pagmamahalan ninyo sa Simbahan!`,
    expressAvailabilityCta: 'Mag-volunteer for an upcoming Weekend',
    availabilitySentBadge: '✓ Naipadala na ang Availability',
    upcomingZoneWeekendsLabel: 'Upcoming Zone Weekends — tara, mag-serve!',
    rookieAffirmationsLabel: 'Rookie Badges & mga paalala ng pagmamahal',

    inviteTitle: 'invite a couple or priest',
    inviteSubtitle: 'Sino ang gusto mong i-invite sa Weekend?',
    referToPillar1Cta: 'Mag-refer ng couple o pari sa Pillar 1',
    copyInviteLinkCta: 'Copy invite link',
    inviteLinkCopiedCta: 'Na-copy na ang invite link!',
    upcomingInviteWeekendsLabel: 'Upcoming Weekends na pwedeng i-share sa kaibigan o pari',
    myInvitedCandidatesLabel: 'Mga in-invite namin',
    openCommunityCalendarCta: 'Tingnan ang community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Maglaan ng 10 minutes para sa Love Letter at 10 minutes para sa Dialogue.',
    dqNewQuestionCta: 'Ibang tanong',
    dqCopyQuestionCta: 'Copy tanong',
    dqCopiedCta: 'Na-copy na!',
    dqStartWriteTimer: 'Start 10m Write',
    dqStartDialogueTimer: 'Start 10m Dialogue',
    dqPrivacyNote: 'Sacred Conjugal Boundary: ang Love Letter ninyo ay para lamang sa inyong dalawa.',

    dialectPickerLabel: 'Wika',
    preferredDialectHeading: 'Preferred dialect sa portal',
    preferredDialectHelper:
      'Gagamitin ang napiling dialect sa inyong dashboard at daily 10/10 Dialogue questions habang pinapanatili ang mga WWME terms.',
  },

  cebuano: {
    giveWeekendTitle: 'give a Weekend',
    giveWeekendSubtitle: 'Ipaambit nato ang grasya sa atong sakramento sa Simbahan.',
    giveWeekendBannerLead: (name) =>
      `Pinanggang ${name}, dakong gasa ang inyong sakramento sa Simbahan!`,
    expressAvailabilityCta: 'Gusto ko mag-serve sa umaabot nga Weekend',
    availabilitySentBadge: '✓ Napadala na ang Availability',
    upcomingZoneWeekendsLabel: 'Umaabot nga mga Weekend — mag-alagad kita',
    rookieAffirmationsLabel: 'Rookie Badges ug mga pulong sa pagdasig',

    inviteTitle: 'invite a couple or priest',
    inviteSubtitle: 'Kinsa ang gusto nimo i-invite sa Weekend?',
    referToPillar1Cta: 'Mag-refer og couple o pari sa Pillar 1',
    copyInviteLinkCta: 'Kopyaha ang invite link',
    inviteLinkCopiedCta: 'Nakopya na ang invite link!',
    upcomingInviteWeekendsLabel: 'Mga umaabot nga Weekend nga ma-invite-an',
    myInvitedCandidatesLabel: 'Among mga gi-invite',
    openCommunityCalendarCta: 'Ablihi ang community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Paghatag og 10 minutos para sa Love Letter ug 10 minutos para sa Dialogue.',
    dqNewQuestionCta: 'Laing pangutana',
    dqCopyQuestionCta: 'Kopyaha ang pangutana',
    dqCopiedCta: 'Nakopya na!',
    dqStartWriteTimer: 'Start 10m Write',
    dqStartDialogueTimer: 'Start 10m Dialogue',
    dqPrivacyNote: 'Sacred Conjugal Boundary: ang inyong Love Letter dili gyud i-save sa portal.',

    dialectPickerLabel: 'Pinulongan',
    preferredDialectHeading: 'Gusto nga pinulongan (dialect)',
    preferredDialectHelper:
      'Ang inyong dashboard ug daily 10/10 Dialogue questions mogamit niini nga pinulongan.',
  },

  hiligaynon: {
    giveWeekendTitle: 'give a Weekend',
    giveWeekendSubtitle: 'Ipaambit naton ang grasya sang aton sakramento sa Simbahan.',
    giveWeekendBannerLead: (name) =>
      `Palangga nga ${name}, dako nga regalo ang inyo sakramento sa Simbahan!`,
    expressAvailabilityCta: 'Gusto ko mag-serve sa masunod nga Weekend',
    availabilitySentBadge: '✓ Napadala na ang Availability',
    upcomingZoneWeekendsLabel: 'Masunod nga mga Weekend — mag-alagad kita',
    rookieAffirmationsLabel: 'Rookie Badges kag mga tinaga sang pagpalangga',

    inviteTitle: 'invite a couple or priest',
    inviteSubtitle: 'Sin-o ang gusto mo i-invite sa Weekend?',
    referToPillar1Cta: 'Mag-refer sang couple ukon pari sa Pillar 1',
    copyInviteLinkCta: 'Kopyaha ang invite link',
    inviteLinkCopiedCta: 'Nakopya na ang invite link!',
    upcomingInviteWeekendsLabel: 'Masunod nga mga Weekend nga pwede i-share',
    myInvitedCandidatesLabel: 'Amon mga gin-invite',
    openCommunityCalendarCta: 'Buksan ang community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Maghatag sang 10 minutos para sa Love Letter kag 10 minutos para sa Dialogue.',
    dqNewQuestionCta: 'Lain nga pamangkot',
    dqCopyQuestionCta: 'Kopyaha ang pamangkot',
    dqCopiedCta: 'Nakopya na!',
    dqStartWriteTimer: 'Start 10m Write',
    dqStartDialogueTimer: 'Start 10m Dialogue',
    dqPrivacyNote: 'Sacred Conjugal Boundary: ang inyo Love Letter indi gid pag-i-save diri.',

    dialectPickerLabel: 'Hambalanon',
    preferredDialectHeading: 'Gusto nga hambalanon (dialect)',
    preferredDialectHelper:
      'Ang inyo dashboard kag daily 10/10 Dialogue questions magagamit sini nga hambalanon.',
  },

  bikol: {
    giveWeekendTitle: 'give a Weekend',
    giveWeekendSubtitle: 'Ihiras ta an grasya kan satong sakramento sa Simbahan.',
    giveWeekendBannerLead: (name) =>
      `Namomotan na ${name}, dakulang regalo an saindong sakramento sa Simbahan!`,
    expressAvailabilityCta: 'Mawot kong mag-serve sa masunod na Weekend',
    availabilitySentBadge: '✓ Naipadara na an Availability',
    upcomingZoneWeekendsLabel: 'Masunod na mga Weekend — mag-serbi kita',
    rookieAffirmationsLabel: 'Rookie Badges asin mga tataramon nin pagpadaba',

    inviteTitle: 'invite a couple or priest',
    inviteSubtitle: 'Siisay an gusto mong i-invite sa Weekend?',
    referToPillar1Cta: 'Mag-refer nin couple o padi sa Pillar 1',
    copyInviteLinkCta: 'Kopyahon an invite link',
    inviteLinkCopiedCta: 'Nakopya na an invite link!',
    upcomingInviteWeekendsLabel: 'Masunod na mga Weekend na pwedeng i-share',
    myInvitedCandidatesLabel: 'Samong mga in-invite',
    openCommunityCalendarCta: 'Buksan an community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Magtao nin 10 minutos para sa Love Letter asin 10 minutos para sa Dialogue.',
    dqNewQuestionCta: 'Ibang hapot',
    dqCopyQuestionCta: 'Kopyahon an hapot',
    dqCopiedCta: 'Nakopya na!',
    dqStartWriteTimer: 'Start 10m Write',
    dqStartDialogueTimer: 'Start 10m Dialogue',
    dqPrivacyNote: 'Sacred Conjugal Boundary: an saindong Love Letter dai nanggad isinesave digdi.',

    dialectPickerLabel: 'Tataramon',
    preferredDialectHeading: 'Piniling tataramon (dialect)',
    preferredDialectHelper:
      'An saindong dashboard asin daily 10/10 Dialogue questions magamit kaining tataramon.',
  },
};

export function getDialectCopy(dialect: SupportedDialect | undefined): DialectCopy {
  return DICTIONARY[dialect ?? 'english'] ?? DICTIONARY.english;
}

/**
 * Curated gut-level 10/10 Dialogue Question translations in each Philippine dialect,
 * always preserving HDIF, WAMF, Weekend, Dialogue, 10/10, Love Letter, Love Circle, and WEDS.
 */
const LOCALIZED_DQ_BANK: Record<
  Exclude<SupportedDialect, 'english'>,
  Array<{ couple: string; religious: string }>
> = {
  taglish: [
    {
      couple: 'Paano kita tinatrato bilang isang gift na dapat pahalagahan? HDIF about my answer?',
      religious: 'Paano ko nararamdaman ang presensya ng Diyos sa aking ministry ngayong linggo? HDIF about this?',
    },
    {
      couple: 'Kailan ko huling naramdaman na super close tayo at safe akong mag-share sa iyo? WAMF as I remember this?',
      religious: 'Sino sa aking parish o community ang nagpaalala sa akin ng kabutihan ng Diyos kamakailan? HDIF?',
    },
    {
      couple: 'Ano ang isang simpleng bagay na ginagawa mo na nagpapangiti sa puso ko araw-araw? HDIF telling you this?',
      religious: 'Sa gitna ng pagod sa paglilingkod, saan ko nararamdaman ang kagalakan ng aking bokasyon? WAMF?',
    },
    {
      couple: 'May pagkakataon ba na napapunta tayo sa Married singles lifestyle dahil sa busyness? HDIF about this?',
      religious: 'Paano ko mas maipapakita ang mapagmahal na pakikinig sa ating Love Circle at parokya? HDIF?',
    },
    {
      couple: 'Ano ang pinaka-ipinagpapasalamat ko sa Diyos tungkol sa ating sakramento ngayon? WAMF?',
      religious: 'Ano ang isang malalim na pasasalamat sa puso ko para sa mga pamilyang nakakasama ko sa Weekend? HDIF?',
    },
  ],
  cebuano: [
    {
      couple: 'Unsaon nako pagtrato kanimo isip usa ka gift nga angayng pabilhan? HDIF about my answer?',
      religious: 'Giunsa nako pagbati ang gugma sa Ginoo diha sa akong pag-alagad karong semanaha? HDIF?',
    },
    {
      couple: 'Kanus-a ko katapusang mibati nga duol kaayo ta ug luwas ko nga mo-share sa akong kasingkasing? WAMF?',
      religious: 'Kinsa sa akong parokya o Love Circle ang nakapadasig sa akong bokasyon bag-o lang? HDIF?',
    },
    {
      couple: 'Unsa ang usa ka yano nga butang nga imong gibuhat nga makapalipay sa akong dughan matag adlaw? HDIF?',
      religious: 'Bisan sa kakapoy sa pagpangalagad, asa nako mabati ang kalipay sa akong bokasyon? WAMF?',
    },
    {
      couple: 'Aduna bay mga higayon nga mapadulong ta sa Married singles lifestyle tungod sa ka-busy? HDIF about this?',
      religious: 'Unsaon nako paghatag og mas lawom nga pagpaminaw sa mga magtiayon nga among kauban? HDIF?',
    },
    {
      couple: 'Unsa ang akong kinadak-ang pasalamat sa Ginoo alang sa atong kaminyuon karon? WAMF?',
      religious: 'Unsa ang akong lawom nga pasalamat alang sa mga pamilya nga nakaila nako sa Weekend? HDIF?',
    },
  ],
  hiligaynon: [
    {
      couple: 'Paano ko ikaw ginatrato bilang isa ka gift nga dapat palanggaon? HDIF about my answer?',
      religious: 'Paano ko nabatyagan ang gugma sang Ginoo sa akon pag-alagad subong nga semana? HDIF?',
    },
    {
      couple: 'San-o ko ulihi nabatyagan nga malapit gid kita kag hilway ako mag-share sa imo? WAMF?',
      religious: 'Sin-o sa akon parokya ukon Love Circle ang nagpabakod sang akon bokasyon sining karon lang? HDIF?',
    },
    {
      couple: 'Ano ang isa ka simple nga butang nga imo ginahimo nga nagapahalipay sang akon tagipusuon? HDIF?',
      religious: 'Sa tunga sang kakapoy sa pag-alagad, diin ko nabatyagan ang kalipay sang akon bokasyon? WAMF?',
    },
    {
      couple: 'May mga tion bala nga nagapadulong kita sa Married singles lifestyle tungod sa kasakuon? HDIF?',
      religious: 'Paano ko mas mapakita ang mapinalanggaon nga pagpamati sa aton komunidad? HDIF?',
    },
    {
      couple: 'Ano ang akon pinakadako nga pagpasalamat sa Ginoo para sa aton sakramento subong? WAMF?',
      religious: 'Ano ang madalom ko nga pagpasalamat para sa mga pamilya nga nakilala ko sa Weekend? HDIF?',
    },
  ],
  bikol: [
    {
      couple: 'Pano taka tinatrato bilang sarong gift na dapat atamanon? HDIF about my answer?',
      religious: 'Pano ko namamatean an pagkamoot kan Kagurangnan sa sakong paglingkod ngonyan na semana? HDIF?',
    },
    {
      couple: 'Kasuarin ko huring namatean na harani kitang marhay asin ligtas akong mag-share saimo? WAMF?',
      religious: 'Siisay sa sakong parokya o Love Circle an nagpakusog kan sakong bokasyon ngonyan? HDIF?',
    },
    {
      couple: 'Ano an sarong simpleng bagay na ginigibo mo na nakakaogma sa sakong puso aroaldaw? HDIF?',
      religious: 'Sa tahaw kan kapagalan sa paglingkod, sain ko namamatean an kaogmahan kan sakong bokasyon? WAMF?',
    },
    {
      couple: 'Igwa daw nin mga pagkakataon na nadadara kita sa Married singles lifestyle huli sa ka-busy? HDIF?',
      religious: 'Pano ko mas maipapahiling an mamomoton na paghinanyog sa satong komunidad? HDIF?',
    },
    {
      couple: 'Ano an pinakadakulang pasasalamat ko sa Diyos para sa satong sakramento ngonyan? WAMF?',
      religious: 'Ano an hararom kong pasasalamat para sa mga pamilyang nakakaibahan ko sa Weekend? HDIF?',
    },
  ],
};

/**
 * Returns the localized text for a 10/10 Dialogue Question.
 * For English, returns the exact original question.
 * For Philippine dialects, deterministically maps to a warm, gut-level translation
 * in that dialect (preserving HDIF / WAMF and the untranslatable WWME lexicon).
 */
export function getLocalizedDialogueQuestion(
  question: DialogueQuestion,
  dialect: SupportedDialect
): string {
  if (dialect === 'english') return question.question;
  const bank = LOCALIZED_DQ_BANK[dialect];
  if (!bank || bank.length === 0) return question.question;
  let hash = 0;
  for (let i = 0; i < question.id.length; i++) {
    hash = (hash * 31 + question.id.charCodeAt(i)) >>> 0;
  }
  const entry = bank[hash % bank.length];
  return question.vocation === 'religious' ? entry.religious : entry.couple;
}
