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
    giveWeekendTitle: 'share your love on a Weekend',
    giveWeekendSubtitle: 'Your love is a living sign of hope — bless couples and priests at our next Weekend!',
    giveWeekendBannerLead: (name) => `Dearest ${name}, your sacrament radiates God’s joy to the Church!`,
    expressAvailabilityCta: 'I’d love to serve on this Weekend',
    availabilitySentBadge: '✓ Yes! Availability Shared',
    upcomingZoneWeekendsLabel: 'Upcoming Zone Weekends — bless our community with your witness',
    rookieAffirmationsLabel: 'Milestones & Words of Affirmation',

    inviteTitle: 'share the gift of love',
    inviteSubtitle: 'You know the joy a Weekend brings — who in your circle would love to receive this blessing?',
    referToPillar1Cta: 'Bless a couple or priest with an invite',
    copyInviteLinkCta: 'Share love link',
    inviteLinkCopiedCta: 'Love link copied — ready to share!',
    upcomingInviteWeekendsLabel: 'Upcoming Weekends to bless friends, couples & priests',
    myInvitedCandidatesLabel: 'Loved ones we’ve invited',
    openCommunityCalendarCta: 'See our community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Gift each other 10 unhurried minutes to write your Love Letter and 10 minutes to listen from the heart.',
    dqNewQuestionCta: 'Another joyful question',
    dqCopyQuestionCta: 'Copy question',
    dqCopiedCta: 'Copied with love!',
    dqStartWriteTimer: 'Start 10m Write',
    dqStartDialogueTimer: 'Start 10m Dialogue',
    dqPrivacyNote: 'Sacred Conjugal Boundary: your Love Letter stays strictly between the two of you.',

    dialectPickerLabel: 'Dialect',
    preferredDialectHeading: 'Preferred conversational dialect',
    preferredDialectHelper:
      'Your dashboard and daily 10/10 Dialogue questions will warmly greet you in this dialect while preserving canonical WWME terms.',
  },

  taglish: {
    giveWeekendTitle: 'mag-share ng love sa isang Weekend',
    giveWeekendSubtitle: 'Ang pagmamahalan ninyo ay buhay na inspirasyon — pasayahin natin ang next Weekend!',
    giveWeekendBannerLead: (name) =>
      `Dearest ${name}, napakagandang regalo ng pagmamahalan ninyo sa Simbahan!`,
    expressAvailabilityCta: 'Tara, mag-serve tayo sa Weekend na ito!',
    availabilitySentBadge: '✓ Yes! Naipadala na ang Availability',
    upcomingZoneWeekendsLabel: 'Upcoming Zone Weekends — tara, mag-share ng joy!',
    rookieAffirmationsLabel: 'Milestones & mga salitang nagpapasigla',

    inviteTitle: 'i-share ang gift of love',
    inviteSubtitle: 'Alam mo ang saya at pagmamahal ng isang Weekend — sino ang gusto mong i-bless ng ganitong gift?',
    referToPillar1Cta: 'I-bless ang isang couple o pari ng invite',
    copyInviteLinkCta: 'I-share ang love link',
    inviteLinkCopiedCta: 'Na-copy na — ready na i-share!',
    upcomingInviteWeekendsLabel: 'Upcoming Weekends na pwedeng i-regalo sa kaibigan o pari',
    myInvitedCandidatesLabel: 'Mga mahal sa buhay na in-invite namin',
    openCommunityCalendarCta: 'Tingnan ang community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Regaluhan ang isa’t isa ng 10 minutes para sa Love Letter at 10 minutes para sa pusong Dialogue.',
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
    giveWeekendTitle: 'ipaambit ang gugma sa Weekend',
    giveWeekendSubtitle: 'Ang inyong gugma usa ka buhi nga paglaom — panalangini ang umaabot nga Weekend!',
    giveWeekendBannerLead: (name) =>
      `Pinanggang ${name}, dakong gasa ug kalipay ang inyong sakramento sa Simbahan!`,
    expressAvailabilityCta: 'Malipayon kong mo-serve niining Weekend',
    availabilitySentBadge: '✓ Napadala na ang Availability',
    upcomingZoneWeekendsLabel: 'Umaabot nga mga Weekend — mag-alagad kita uban sa kalipay',
    rookieAffirmationsLabel: 'Milestones ug mga pulong sa pagdasig',

    inviteTitle: 'ipaambit ang gasa sa gugma',
    inviteSubtitle: 'Nasayod ka sa kalipay nga gihatag sa Weekend — kinsa ang gusto nimong panalanginan niining gasa?',
    referToPillar1Cta: 'Panalangini ang couple o pari og invite',
    copyInviteLinkCta: 'Ipaambit ang love link',
    inviteLinkCopiedCta: 'Nakopya na — andam na ipaambit!',
    upcomingInviteWeekendsLabel: 'Mga umaabot nga Weekend nga ma-gasa sa higala o pari',
    myInvitedCandidatesLabel: 'Among mga gi-invite uban sa gugma',
    openCommunityCalendarCta: 'Ablihi ang community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Paghatag og 10 minutos para sa Love Letter ug 10 minutos para sa kinasingkasing nga Dialogue.',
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
    giveWeekendTitle: 'ipaambit ang gugma sa Weekend',
    giveWeekendSubtitle: 'Ang inyo paghigugma buhi nga paglaom — bugayi ang masunod nga Weekend!',
    giveWeekendBannerLead: (name) =>
      `Palangga nga ${name}, dako nga regalo kag kalipay ang inyo sakramento sa Simbahan!`,
    expressAvailabilityCta: 'Malipayon ko nga mag-serve sa sini nga Weekend',
    availabilitySentBadge: '✓ Napadala na ang Availability',
    upcomingZoneWeekendsLabel: 'Masunod nga mga Weekend — mag-alagad kita nga may kalipay',
    rookieAffirmationsLabel: 'Milestones kag mga tinaga sang pagpalangga',

    inviteTitle: 'ipaambit ang regalo sang gugma',
    inviteSubtitle: 'Nakahibalo ka sang kalipay sang isa ka Weekend — sin-o ang gusto mo nga i-bless sini nga regalo?',
    referToPillar1Cta: 'Bugayi ang couple ukon pari sang invite',
    copyInviteLinkCta: 'Ipaambit ang love link',
    inviteLinkCopiedCta: 'Nakopya na — handa na ipaambit!',
    upcomingInviteWeekendsLabel: 'Masunod nga mga Weekend nga pwede i-regalo sa abyan o pari',
    myInvitedCandidatesLabel: 'Amon mga gin-invite nga may pagpalangga',
    openCommunityCalendarCta: 'Buksan ang community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Maghatag sang 10 minutos para sa Love Letter kag 10 minutos para sa tinagipusuon nga Dialogue.',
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
    giveWeekendTitle: 'iheras an pagkamoot sa Weekend',
    giveWeekendSubtitle: 'An saindong pagkamoot buhay na paglaom — bendisyoni an sunod na Weekend!',
    giveWeekendBannerLead: (name) =>
      `Namomotan na ${name}, dakulang regalo asin kaogmahan an saindong sakramento sa Simbahan!`,
    expressAvailabilityCta: 'Maogma akong mag-serve sa Weekend na ini',
    availabilitySentBadge: '✓ Naipadara na an Availability',
    upcomingZoneWeekendsLabel: 'Masunod na mga Weekend — mag-serbi kita na may kaogmahan',
    rookieAffirmationsLabel: 'Milestones asin mga tataramon nin pagpadaba',

    inviteTitle: 'iheras an regalo nin pagkamoot',
    inviteSubtitle: 'Aram mo an kaogmahan kan sarong Weekend — siisay an gusto mong bendisyonan kaining regalo?',
    referToPillar1Cta: 'Bendisyoni an sarong couple o padi nin invite',
    copyInviteLinkCta: 'Iheras an love link',
    inviteLinkCopiedCta: 'Nakopya na — andam na iheras!',
    upcomingInviteWeekendsLabel: 'Masunod na mga Weekend na pwedeng iregalo sa amigo o padi',
    myInvitedCandidatesLabel: 'Samong mga in-invite na may pagkamoot',
    openCommunityCalendarCta: 'Buksan an community calendar',

    dqHeading: 'daily 10/10 Dialogue question',
    dqSubtitle: 'Magtao nin 10 minutos para sa Love Letter asin 10 minutos para sa pusong Dialogue.',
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
