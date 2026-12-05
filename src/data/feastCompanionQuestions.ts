/**
 * WWME 365-Day Feast- & Holy Day-Anchored Dialogue Companion Dataset
 * Pure client-side static TypeScript module (zero Firestore reads).
 *
 * Includes:
 * - All 366 fixed calendar entries (01-01 through 12-31, including Leap Day 02-29)
 * - All 22 Philippine CBCP & WWME movable/rule-based liturgical celebrations
 * - Vocation-aware prompts for both Married Couples and Priests & Religious (AO2019-aligned)
 * - Dialect support (English, Taglish, Cebuano, Hiligaynon, Bikol)
 */

export type FeastCategory =
  | 'ph_holy_day'
  | 'major_solemnity'
  | 'wwme_milestone'
  | 'married_saints'
  | 'holy_orders_consecrated'
  | 'philippine_feast'
  | 'daily_ordinary';

export interface LocalizedFeastPrompt {
  en: string;
  taglish?: string;
  ceb?: string;
  hil?: string;
  bik?: string;
}

export interface FeastDialogueEntry {
  id: string;                     // e.g., 'movable:easter_sunday' or 'fixed:12-08'
  dateKey?: string;               // 'MM-DD' for fixed calendar dates (01-01 to 12-31)
  movableRule?: string;           // e.g., 'easter+0', 'wmd_feb_2nd_sun'
  title: string;                  // Feast / Memorial / Liturgical Day title
  category: FeastCategory;
  liturgicalNote?: string;        // e.g., 'CBCP Holy Day of Obligation'
  coupleQuestion: LocalizedFeastPrompt;
  priestReligiousQuestion: LocalizedFeastPrompt;
}

export const FEAST_CATEGORY_META: Record<
  FeastCategory,
  { badgeLabel: string; emoji: string; badgeClass: string }
> = {
  ph_holy_day: {
    badgeLabel: 'PH Holy Day of Obligation',
    emoji: '🇵🇭',
    badgeClass: 'bg-[#CB333B]/10 text-[#CB333B] border-[#CB333B]/35',
  },
  major_solemnity: {
    badgeLabel: 'Major Solemnity / Feast',
    emoji: '✨',
    badgeClass: 'bg-[#F0B323]/20 text-[#7A5800] border-[#F0B323]/55',
  },
  wwme_milestone: {
    badgeLabel: 'WWME Milestone',
    emoji: '🕊️',
    badgeClass: 'bg-[#CB333B]/10 text-[#CB333B] border-[#F0B323]/60',
  },
  married_saints: {
    badgeLabel: 'Married Saints & Patrons',
    emoji: '💍',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  holy_orders_consecrated: {
    badgeLabel: 'Holy Orders & Consecrated Life',
    emoji: '✝️',
    badgeClass: 'bg-[#00A3AD]/12 text-[#006B72] border-[#00A3AD]/35',
  },
  philippine_feast: {
    badgeLabel: 'Philippine Feast & Devotion',
    emoji: '🇵🇭',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  daily_ordinary: {
    badgeLabel: 'Daily Liturgical Companion',
    emoji: '📅',
    badgeClass: 'bg-slate-100 text-[#53565A] border-slate-200',
  },
};

export const MOVABLE_FEAST_ENTRIES: FeastDialogueEntry[] = [
  {
    "id": "movable:epiphany",
    "movableRule": "ph_epiphany_sun_jan_2_8",
    "title": "Solemnity of the Epiphany of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Philippine CBCP Norm · Transferred to Sunday between Jan 2–8",
    "coupleQuestion": {
      "en": "Like the Magi offering gold, frankincense, and myrrh to the Christ Child, what gift of myself do I want to offer you more generously this year? HDIFAT?",
      "taglish": "Tulad ng mga Mago na nag-alay ng ginto, kamangyan, at mira kay Hesus, anong regalo ng sarili ko ang nais kong mas buong-pusong ialay sa iyo ngayong taon? HDIFAT?",
      "ceb": "Sama sa mga Mago nga naghalad og bulawan, insenso, ug mira kang Hesus, unsang gasa sa akong kaugalingon ang gusto kong ihalad kanimo nga mas madagayaon karong tuiga? HDIFAT?",
      "hil": "Subong sang mga Mago nga naghalad sing bulawan, insenso, kag mira kay Hesus, ano nga regalo sang akon kaugalingon ang luyag ko ihalad sa imo sini nga tuig? HDIFAT?",
      "bik": "Arog kan mga Mago na nagdolot nin bulawan, insenso, asin mira ki Hesus, anong regalo kan sakong sadiri an boot kong mas buong-pusong idolot saimo ngonyan na taon? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Like the Magi following the star and offering their treasures to Christ, what gift of my heart and ministry do I feel invited to offer more generously to God's people this year? HDIFAT?",
      "taglish": "Tulad ng mga Mago na sumunod sa bituin at nag-alay kay Kristo, anong regalo ng aking puso at ministeryo ang nais kong mas buong-pusong ialay sa bayan ng Diyos ngayong taon? HDIFAT?",
      "ceb": "Sama sa mga Mago nga misunod sa bituon ug naghalad kang Kristo, unsang gasa sa akong kasingkasing ug ministeryo ang buot kong ihalad sa katawhan sa Diyos karong tuiga? HDIFAT?",
      "hil": "Subong sang mga Mago nga nagsunod sa bituon kag naghalad kay Kristo, ano nga regalo sang akon tagipusuon kag ministeryo ang gusto ko ihalad sa katawhan sang Diyos sini nga tuig? HDIFAT?",
      "bik": "Arog kan mga Mago na nagsunod sa bitoon asin nagdolot ki Kristo, anong regalo kan sakong puso asin ministeryo an boot kong idolot sa banwaan kan Diyos ngonyan na taon? HDIFAT?"
    }
  },
  {
    "id": "movable:santo_nino",
    "movableRule": "ph_santo_nino_jan_3rd_sun",
    "title": "Feast of the Santo Niño (Child Jesus)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Feast · 3rd Sunday of January (Pit Señor!)",
    "coupleQuestion": {
      "en": "Looking at the Child Jesus holding the world in His small hands, how do I feel about trusting Him with our marriage with childlike joy and surrender? WAMFAMA?",
      "taglish": "Sa pagtingin sa Batang Hesus (Santo Niño) na hawak ang mundo sa Kanyang munting kamay, ano ang nararamdaman ko sa pagtitiwala sa Kanya ng ating pagsasama nang may galak at pagsuko tulad ng isang bata? WAMFAMA?",
      "ceb": "Sa pagtan-aw sa Batang Hesus (Santo Niño) nga nagkupot sa kalibotan sa Iyang gagmayng kamot, unsa ang akong gibati sa pagsalig Kaniya sa atong kaminyoon uban sa kalipay sa usa ka bata? WAMFAMA?",
      "hil": "Sa pagtan-aw sa Batang Hesus (Santo Niño) nga nagauyat sang kalibutan sa Iya gamay nga kamot, ano ang akon balatyagon sa pagsalig sa Iya sang aton pag-asawahay nga may kalipay sang bata? WAMFAMA?",
      "bik": "Sa paghiling sa Aking Hesus (Santo Niño) na kapot an kinaban sa Saiyang saradit na kamot, ano an namamatean ko sa pagtiwala sa Saiya kan satuyang pag-ibahan nin may kaogmahan? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Looking at the Santo Niño holding the world in His small hands, how do I feel about trusting Christ with my vocation and parish with childlike joy and surrender? WAMFAMA?",
      "taglish": "Sa pagtingin sa Santo Niño na hawak ang mundo sa Kanyang munting kamay, ano ang nararamdaman ko sa pagtitiwala kay Kristo ng aking bokasyon at parokya nang may galak at pagsuko tulad ng bata? WAMFAMA?",
      "ceb": "Sa pagtan-aw sa Santo Niño nga nagkupot sa kalibotan, unsa ang akong gibati sa pagsalig kang Kristo sa akong bokasyon ug parokya uban sa kalipay sa usa ka bata? WAMFAMA?",
      "hil": "Sa pagtan-aw sa Santo Niño nga nagauyat sang kalibutan, ano ang akon balatyagon sa pagsalig kay Kristo sang akon bokasyon kag parokya nga may kalipay sang bata? WAMFAMA?",
      "bik": "Sa paghiling sa Santo Niño na kapot an kinaban, ano an namamatean ko sa pagtiwala ki Kristo kan sakong bokasyon asin parokya nin may kaogmahan? WAMFAMA?"
    }
  },
  {
    "id": "movable:world_marriage_day",
    "movableRule": "wmd_feb_2nd_sun",
    "title": "World Marriage Day (Sponsored by WWME)",
    "category": "wwme_milestone",
    "liturgicalNote": "WWME Global Celebration · 2nd Sunday of February",
    "coupleQuestion": {
      "en": "Celebrating the beauty of our Sacrament today, what makes me most grateful that I said \"I do\" to you—and continue to choose you every day? HDIFTYT?",
      "taglish": "Sa pagdiriwang ng ganda ng ating Sakramento ngayong World Marriage Day, ano ang pinaka-ipinagpapasalamat ko na sinabi ko ang \"I do\" sa iyo—at patuloy kitang pinipili araw-araw? HDIFTYT?",
      "ceb": "Sa pagsaulog sa katahom sa atong Sakramento karong World Marriage Day, unsa ang pinakagipasalamatan nako nga miingon ko og \"I do\" kanimo—ug nagpadayon sa pagpili kanimo matag adlaw? HDIFTYT?",
      "hil": "Sa pagsaulog sang katahom sang aton Sakramento subong nga World Marriage Day, ano ang pinakaginapasalamatan ko nga nagsiling ako sing \"I do\" sa imo—kag padayon ko ikaw ginapili adlaw-adlaw? HDIFTYT?",
      "bik": "Sa pagselebrar kan kagayonan kan satuyang Sakramento ngonyan na World Marriage Day, ano an pinakapinapasalamatan ko na nagsabi ako nin \"I do\" saimo—asin padagos takang pinipili aroaldaw? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "On World Marriage Day, celebrating the intertwined Sacraments of Matrimony and Holy Orders, how have faithful married couples in WWME encouraged and enriched my priestly or consecrated life? HDIFTYT?",
      "taglish": "Ngayong World Marriage Day, habang ipinagdiriwang natin ang ugnayan ng Sakramento ng Kasal at Pagkapari, paano nakapagpasigla at nakapagpayaman sa aking bokasyon ang mga tapat na mag-asawa sa WWME? HDIFTYT?",
      "ceb": "Karong World Marriage Day, sa pagsaulog sa panaghiusa sa Sakramento sa Kaminyoon ug Pagkapari, giunsa pagpalig-on sa mga magtiayon sa WWME ang akong bokasyon? HDIFTYT?",
      "hil": "Subong nga World Marriage Day, paano napabaskog kag napamanggaranon sang mga matutom nga mag-asawa sa WWME ang akon bokasyon bilang pari ukon relihiyoso? HDIFTYT?",
      "bik": "Ngonyan na World Marriage Day, pano napakusog asin napayaman kan mga maimbod na mag-agom sa WWME an sakong bokasyon bilang padi o relihiyoso? HDIFTYT?"
    }
  },
  {
    "id": "movable:ash_wednesday",
    "movableRule": "easter-46",
    "title": "Ash Wednesday",
    "category": "major_solemnity",
    "liturgicalNote": "Beginning of Lent · Day of Fasting & Abstinence",
    "coupleQuestion": {
      "en": "\"Remember that you are dust, and to dust you shall return.\" Remembering how brief and precious life is, what do I want to prioritize more in our marriage during this Lent? HDIFTYT?",
      "taglish": "\"Alalahanin mong ikaw ay alabok, at sa alabok ka rin babalik.\" Sa pag-alala kung gaano kaikli at kahalaga ang buhay, ano ang nais kong mas unahin sa ating pagsasama ngayong Kuwaresma? HDIFTYT?",
      "ceb": "\"Hinumdomi nga abog ka, ug sa abog ka mobalik.\" Sa paghinumdom kon unsa kamubo ug kabililhon ang kinabuhi, unsa ang buot kong unahon sa atong kaminyoon niining Kwaresma? HDIFTYT?",
      "hil": "\"Dumduma nga yab-ok ka, kag sa yab-ok ka magabalik.\" Sa pagdumdom kon ano kalip-ot kag kahamili ang kabuhi, ano ang gusto ko unahon sa aton pag-asawahay sini nga Kwaresma? HDIFTYT?",
      "bik": "\"Giromdoma na alpog ka, asin sa alpog ka mabalik.\" Sa paggiromdom kun gurano kahalipot an buhay, ano an boot kong mas inoton sa satuyang pag-ibahan ngonyan na Kwaresma? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "\"Remember that you are dust, and to dust you shall return.\" Remembering how brief and precious life is, what relationship or interior conversion do I want to prioritize during this Lent? HDIFTYT?",
      "taglish": "\"Alalahanin mong ikaw ay alabok.\" Sa pag-alala kung gaano kahalaga ang buhay, anong relasyon o panloob na pagbabago ang nais kong unahin ngayong Kuwaresma? HDIFTYT?"
    }
  },
  {
    "id": "movable:palm_sunday",
    "movableRule": "easter-7",
    "title": "Palm Sunday of the Passion of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Opening of Holy Week",
    "coupleQuestion": {
      "en": "The crowds cheered Jesus and days later abandoned Him. When is it hardest for me to stay faithful and tender toward you when the \"cheers\" fade into daily struggle? HDIFAMA?",
      "taglish": "Nagbunyi ang mga tao kay Hesus ngunit makalipas ang ilang araw ay iniwan Siya. Kailan pinakamahirap para sa akin na manatiling tapat at malambing sa iyo kapag napalitan na ng hirap ng araw-araw ang saya? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "The crowds cheered Jesus and days later abandoned Him. When is it hardest for me to stay faithful and tender toward God and the people I serve when the \"cheers\" fade into quiet daily struggle? HDIFAMA?"
    }
  },
  {
    "id": "movable:holy_thursday",
    "movableRule": "easter-3",
    "title": "Holy Thursday · Evening Mass of the Lord's Supper",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "Sacred Paschal Triduum · Institution of the Eucharist & Ministerial Priesthood",
    "coupleQuestion": {
      "en": "Jesus knelt to wash His disciples' feet. What is one humble way I can \"wash your feet\" in love this week? HDIFAT?",
      "taglish": "Lumuhod si Hesus upang hugasan ang paa ng Kanyang mga alagad. Ano ang isang mapagpakumbabang paraan na maaari kong \"hugasan ang iyong mga paa\" sa pagmamahal ngayong linggo? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "On this night when Christ instituted the Eucharist and the Ministerial Priesthood and knelt to wash His disciples' feet, what does \"washing the feet\" of those entrusted to me feel like in my heart today? HDIFTYT?",
      "taglish": "Sa gabing ito nang itatag ni Kristo ang Eukaristiya at ang Pagkapari at hinugasan ang paa ng mga alagad, ano ang nararamdaman ng puso ko sa pagluhod upang \"hugasan ang paa\" ng mga ipinagkatiwala sa akin? HDIFTYT?"
    }
  },
  {
    "id": "movable:good_friday",
    "movableRule": "easter-2",
    "title": "Good Friday of the Passion of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Sacred Paschal Triduum · Day of Fasting & Abstinence",
    "coupleQuestion": {
      "en": "Standing at the Cross, what pain or disillusionment in my heart do I want to unite with Jesus' suffering today? HDIFTYT?",
      "taglish": "Sa pagtayo sa paanan ng Krus, anong sakit o kabiguan sa puso ko ang nais kong ialay at iisa sa paghihirap ni Hesus ngayong araw? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Standing at the foot of the Cross today, what silent grief, loneliness, or disillusionment in my priestly or consecrated heart do I want to unite with Jesus' suffering? HDIFTYT?"
    }
  },
  {
    "id": "movable:easter_sunday",
    "movableRule": "easter+0",
    "title": "Easter Sunday of the Resurrection of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Solemnity of Solemnities · Alleluia!",
    "coupleQuestion": {
      "en": "Christ is Risen! Where in our marriage have I experienced resurrection—new life rising out of a season that once felt lifeless or hard? WAMF recalling that?",
      "taglish": "Si Kristo ay Muling Nabuhay! Saan sa ating pagsasama ko naranasan ang muling pagkabuhay—bagong buhay na umusbong mula sa isang panahong dati'y tila matamlay o mahirap? WAMF habang inaalala iyon?",
      "ceb": "Nabanhaw si Kristo! Asa sa atong kaminyoon ko nasinati ang pagkabanhaw—bag-ong kinabuhi nga mitubo gikan sa panahon nga kaniadto lisod o luya? WAMF sa paghinumdom niini?",
      "hil": "Nabanhaw si Kristo! Diin sa aton pag-asawahay ko naeksperyensyahan ang pagkabanhaw—bag-o nga kabuhi nga nagtubo halin sa mabudlay nga tinion? WAMF sa pagdumdom sini?",
      "bik": "Nabuhay liwat si Kristo! Sain sa satuyang pag-ibahan ko namatean an pagkabuhay-liwat—bagong buhay na nagtubo hale sa masakit na panahon? WAMF mantang ginigiromdom ini?"
    },
    "priestReligiousQuestion": {
      "en": "Christ is Risen! Where in my priestly or consecrated journey have I experienced resurrection—new joy and life rising out of a season that once felt dry or heavy? WAMF recalling that?",
      "taglish": "Si Kristo ay Muling Nabuhay! Saan sa aking bokasyon ko naranasan ang muling pagkabuhay—bagong sigla at buhay na umusbong mula sa panahong dati'y tila tuyo o mabigat? WAMF habang inaalala iyon?"
    }
  },
  {
    "id": "movable:divine_mercy_sunday",
    "movableRule": "easter+7",
    "title": "Second Sunday of Easter (Divine Mercy Sunday)",
    "category": "major_solemnity",
    "liturgicalNote": "Octave of Easter · Sunday of Divine Mercy",
    "coupleQuestion": {
      "en": "How do I experience God's ocean of mercy through our marriage, and how can we extend that mercy to each other more freely? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I experience God's ocean of mercy in my own weakness, and how can I extend that same unhurried mercy more freely to myself and those around me? HDIFAMA?"
    }
  },
  {
    "id": "movable:good_shepherd_sunday",
    "movableRule": "easter+21",
    "title": "Good Shepherd Sunday · World Day of Prayer for Vocations",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "4th Sunday of Easter · World Day of Prayer for Vocations",
    "coupleQuestion": {
      "en": "On Good Shepherd Sunday, Jesus says, 'My sheep hear my voice.' How have I heard Christ's gentle voice shepherding our marriage—and how can we pray for and encourage vocations to Marriage, Priesthood, and Consecrated Life? HDIFAMA?",
      "taglish": "Ngayong Good Shepherd Sunday, sabi ni Hesus, 'Nakikinig sa tinig Ko ang Aking mga tupa.' Paano ko naririnig ang maamong tinig ni Kristo na gumagabay sa ating pagsasama at sa ating panalangin para sa mga bokasyon? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On Good Shepherd Sunday and World Day of Prayer for Vocations, how do I feel knowing Jesus first shepherds my own heart before asking me to shepherd His flock? WAMFAMA?",
      "taglish": "Ngayong Good Shepherd Sunday at World Day of Prayer for Vocations, ano ang nararamdaman ko na si Hesus muna ang nag-aalaga sa sarili kong puso bago Niya ako tawaging maging pastol ng Kanyang kawan? WAMFAMA?"
    }
  },
  {
    "id": "movable:ascension",
    "movableRule": "easter+42",
    "title": "Solemnity of the Ascension of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Philippine CBCP Norm · Transferred to 7th Sunday of Easter",
    "coupleQuestion": {
      "en": "Jesus ascended yet promised, \"I am with you always.\" How do I sense Christ's presence walking beside us when we are apart during the day? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Jesus ascended yet promised, \"I am with you always.\" When I feel alone in ministry or at the end of a long day, how do I sense Christ walking beside me? WAMFAMA?"
    }
  },
  {
    "id": "movable:pentecost",
    "movableRule": "easter+49",
    "title": "Solemnity of Pentecost",
    "category": "major_solemnity",
    "liturgicalNote": "Birthday of the Church · Outpouring of the Holy Spirit",
    "coupleQuestion": {
      "en": "Come, Holy Spirit! Which fruit of the Spirit (love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control) do I most pray for in myself for our marriage right now? HDIFTYT?",
      "taglish": "Halina, Espiritu Santo! Alin sa mga bunga ng Espiritu (pag-ibig, kagalakan, kapayapaan, pagtitiyaga, kabaitan, kabutihan, katapatan, kahinahunan, pagpipigil sa sarili) ang pinaka-ipinagdarasal ko para sa sarili ko para sa ating pagsasama ngayon? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Come, Holy Spirit! Which fruit of the Spirit (love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control) do I most pray for in myself for my ministry and community right now? HDIFTYT?"
    }
  },
  {
    "id": "movable:mary_mother_of_church",
    "movableRule": "easter+50",
    "title": "Memorial of the Blessed Virgin Mary, Mother of the Church",
    "category": "major_solemnity",
    "liturgicalNote": "Monday after Pentecost · Mother of the Church",
    "coupleQuestion": {
      "en": "From the Cross, Jesus entrusted Mary to the Church as our Mother. How do I experience Mary's gentle, motherly presence nurturing our home as a 'little church'? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "From the Cross, Jesus gave Mary to the beloved disciple as Mother of the Church. When I feel weary in serving the Church, how do I let Mary mother and comfort my heart? HDIFTYT?"
    }
  },
  {
    "id": "movable:eternal_high_priest",
    "movableRule": "easter+53",
    "title": "Feast of Our Lord Jesus Christ, the Eternal High Priest",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "Thursday after Pentecost · Priestly Feast in the Philippines",
    "coupleQuestion": {
      "en": "Honoring Jesus Christ, the Eternal High Priest, how do our baptismal priesthood as a couple and our love for our WWME priests bless the Church together? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On this Feast of Our Lord Jesus Christ, the Eternal High Priest, what does it feel like in my deepest heart to share in Christ's own priesthood and self-offering today? HDIFTYT?",
      "taglish": "Sa Kapistahang ito ni Hesukristo, ang Walang Hanggang Dakilang Pari, ano ang pinakamalalim kong nararamdaman sa pakikibahagi sa mismong pagkapari at pag-aalay ni Kristo ngayon? HDIFTYT?"
    }
  },
  {
    "id": "movable:trinity_sunday",
    "movableRule": "easter+56",
    "title": "Solemnity of the Most Holy Trinity",
    "category": "major_solemnity",
    "liturgicalNote": "Sunday after Pentecost · Communion of Love",
    "coupleQuestion": {
      "en": "God is an eternal communion of love—Father, Son, and Spirit. How does our marital love reflect that communion? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "God is an eternal communion of love—Father, Son, and Holy Spirit. How do my closest friendships and community life reflect that divine communion—and where do I long for deeper unity? WAMFAMA?"
    }
  },
  {
    "id": "movable:corpus_christi",
    "movableRule": "easter+63",
    "title": "Solemnity of the Most Holy Body and Blood of Christ (Corpus Christi)",
    "category": "major_solemnity",
    "liturgicalNote": "Philippine CBCP Norm · Transferred to Sunday after Trinity Sunday",
    "coupleQuestion": {
      "en": "\"This is my body, given up for you.\" How do I feel about giving myself—body, heart, and soul—to you in our daily life? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "\"This is my body, given up for you.\" How do I feel about pouring myself out in love for the Church—and letting Christ nourish my own hungry heart in the Eucharist? HDIFTYT?"
    }
  },
  {
    "id": "movable:sacred_heart",
    "movableRule": "easter+68",
    "title": "Solemnity of the Most Sacred Heart of Jesus · World Day of Prayer for the Sanctification of Priests",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "World Day of Prayer for the Sanctification of Priests · Friday after 2nd Sunday after Pentecost",
    "coupleQuestion": {
      "en": "Jesus' Heart burns with tender, passionate love for us. How can I guard the tenderness of my heart toward you so it never grows cold? HDIFAMA?",
      "taglish": "Ang Puso ni Hesus ay nag-aalab sa maamo at maalab na pagmamahal sa atin. Paano ko mapangangalagaan ang pagiging malambot ng puso ko para sa iyo—at para sa mga pari ngayong Araw ng Panalangin para sa Kanilang Kabanalan? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On this Solemnity of the Sacred Heart and World Day of Prayer for the Sanctification of Priests, how can I guard the tenderness of my heart toward Christ and His people so it never grows guarded or cold? HDIFTYT?",
      "taglish": "Sa Dakilang Kapistahan ng Kamahal-mahalang Puso ni Hesus at Araw ng Panalangin para sa Kabanalan ng mga Pari, paano ko maiingatan ang pagiging malambot ng puso ko para kay Kristo at sa Kanyang bayan? HDIFTYT?"
    }
  },
  {
    "id": "movable:grandparents_day",
    "movableRule": "world_grandparents_jul_4th_sun",
    "title": "World Day for Grandparents & the Elderly",
    "category": "married_saints",
    "liturgicalNote": "4th Sunday of July · Near the Memorial of Sts. Joachim & Anne",
    "coupleQuestion": {
      "en": "On World Day for Grandparents and the Elderly, what wisdom or tenderness from our parents, lolos and lolas, or elder WWME couples warms my heart today? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On World Day for Grandparents and the Elderly, which elder mentor, senior priest, sister, or grandparent-figure has shaped my faith most deeply—and how can I honor them? WAMFAMA?"
    }
  },
  {
    "id": "movable:world_priest_day",
    "movableRule": "wpd_sep_last_sun",
    "title": "World Priest Day (Sponsored by WWME)",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "WWME Global Celebration · Last Sunday of September",
    "coupleQuestion": {
      "en": "On World Priest Day, we celebrate the gift of our priests in the Church and in WWME! Which priest has blessed our marriage most deeply, and how can we express our heartfelt gratitude to him this week? WAMFAMA?",
      "taglish": "Ngayong World Priest Day, ipinagdiriwang natin ang regalo ng ating mga pari sa Simbahan at sa WWME! Sinong pari ang pinaka-nakapagpala sa ating pagsasama, at paano natin maipapadama ang ating pasasalamat sa kanya ngayong linggo? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On World Priest Day, pausing to receive the gratitude and love of the Church and WWME, what moment in my vocation makes me feel most deeply glad that I said 'Yes' to God's call? HDIFTYT?",
      "taglish": "Ngayong World Priest Day, habang tinatanggap ang pasasalamat at pagmamahal ng Simbahan at WWME, anong sandali sa aking bokasyon ang nagpapadama sa akin ng labis na galak na sinabi ko ang 'Oo' sa tawag ng Diyos? HDIFTYT?"
    }
  },
  {
    "id": "movable:christ_the_king",
    "movableRule": "christ_the_king_sun",
    "title": "Solemnity of Our Lord Jesus Christ, King of the Universe",
    "category": "major_solemnity",
    "liturgicalNote": "Last Sunday of the Liturgical Year",
    "coupleQuestion": {
      "en": "Christ's kingdom is a kingdom of truth, grace, justice, love, and peace. How can we make our home a clearer sign of Christ's kingdom? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Christ's kingdom is a kingdom of truth, grace, justice, love, and peace. Where in my heart and ministry am I invited to let Christ reign more freely as King? WAMFAMA?"
    }
  },
  {
    "id": "movable:first_sunday_advent",
    "movableRule": "advent_1st_sun",
    "title": "First Sunday of Advent",
    "category": "major_solemnity",
    "liturgicalNote": "Beginning of the New Liturgical Year",
    "coupleQuestion": {
      "en": "Advent calls us to \"stay awake\" in joyful expectation. What in our relationship am I excited to \"wake up\" and nurture during this new liturgical year? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Advent calls us to \"stay awake\" in joyful expectation. What area of my prayer life or closest relationships am I excited to \"wake up\" and nurture during this new liturgical year? HDIFTYT?"
    }
  },
  {
    "id": "movable:holy_family",
    "movableRule": "holy_family_christmas_octave",
    "title": "Feast of the Holy Family of Jesus, Mary, and Joseph",
    "category": "married_saints",
    "liturgicalNote": "Sunday within the Christmas Octave (or Dec 30 if Christmas falls on Sunday)",
    "coupleQuestion": {
      "en": "Jesus, Mary, and Joseph knew both joy and real-life struggles (displacement, misunderstanding, hard work). What gives me the greatest comfort and inspiration about the Holy Family as the model for our home? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Jesus, Mary, and Joseph knew both deep joy and real human struggles. What gives me the greatest comfort and inspiration about the Holy Family as a model for my spiritual family and community? WAMFAMA?"
    }
  }
];

export const FIXED_FEAST_ENTRIES: FeastDialogueEntry[] = [
  {
    "id": "fixed:01-01",
    "dateKey": "01-01",
    "title": "Solemnity of Mary, Mother of God",
    "category": "ph_holy_day",
    "liturgicalNote": "CBCP Holy Day of Obligation",
    "coupleQuestion": {
      "en": "Like Mary who \"kept all these things, reflecting on them in her heart,\" what single moment from our past year do I treasure most, and what is my deepest hope for us this year? HDIFTYT?",
      "taglish": "Tulad ni Maria na nag-ingat ng lahat sa kanyang puso, anong isang sandali mula sa nakaraang taon ang pinaka-pinapahalagahan ko, at ano ang pinakamalalim kong pag-asa para sa atin ngayong taon? HDIFTYT?",
      "ceb": "Sama kang Maria nga nagtipig sa tanan diha sa iyang kasingkasing, unsang usa ka gutlo sa miaging tuig ang pinakabililhon kanako, ug unsa ang akong pinakalawom nga paglaom alang kanato karong tuiga? HDIFTYT?",
      "hil": "Subong kay Maria nga nagtipig sang tanan sa iya tagipusuon, ano nga isa ka tinion sang nagligad nga tuig ang pinakahamili sa akon, kag ano ang akon pinakadalom nga paglaom para sa aton sini nga tuig? HDIFTYT?",
      "bik": "Arog ki Maria na nag-ingat kan gabos sa saiyang puso, anong sarong oras kan nakaaging taon an pinakapinapahalagahan ko, asin ano an pinakahararom kong paglaom para satuya ngonyan na taon? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Like Mary who \"kept all these things, reflecting on them in her heart,\" what single moment of grace from my past year of priestly or consecrated ministry do I treasure most, and what is my deepest hope for the year ahead? HDIFTYT?",
      "taglish": "Tulad ni Maria na nag-ingat ng lahat sa kanyang puso, anong isang biyaya sa aking bokasyon at ministeryo noong nakaraang taon ang pinaka-pinapahalagahan ko, at ano ang pinakamalalim kong pag-asa ngayong taon? HDIFTYT?",
      "ceb": "Sama kang Maria nga nagtipig sa tanan diha sa iyang kasingkasing, unsang usa ka grasya sa akong bokasyon ug ministeryo sa miaging tuig ang akong giampingan, ug unsa ang akong paglaom karong tuiga? HDIFTYT?",
      "hil": "Subong kay Maria nga nagtipig sang tanan sa iya tagipusuon, ano nga isa ka grasya sa akon bokasyon kag ministeryo sang nagligad nga tuig ang akon ginapakamahal, kag ano ang akon paglaom sini nga tuig? HDIFTYT?",
      "bik": "Arog ki Maria na nag-ingat kan gabos sa saiyang puso, anong sarong grasya sa sakong bokasyon asin ministeryo kan nakaaging taon an pinakapinapahalagahan ko, asin ano an sakong paglaom ngonyan na taon? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-02",
    "dateKey": "01-02",
    "title": "Sts. Basil the Great & Gregory Nazianzen",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "These saints shared a lifelong, soul-deep friendship in Christ. In what way have you been my truest confidant lately? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "These saints shared a lifelong, soul-deep friendship in Christ. In what way have you been my truest confidant lately? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-03",
    "dateKey": "01-03",
    "title": "Most Holy Name of Jesus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I hear Jesus' name spoken in our home, what image of God in our marriage comes to mind? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When I hear Jesus' name spoken in my rectory or community, what image of God in my priestly or consecrated vocation comes to mind? WAMFAMA?"
    }
  },
  {
    "id": "fixed:01-04",
    "dateKey": "01-04",
    "title": "St. Elizabeth Ann Seton",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Mother Seton knew the joys of marriage and the pain of loss. What fear do I carry about our future together that I rarely voice? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Mother Seton knew the joys of marriage and the pain of loss. What fear do I carry about our future together that I rarely voice? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-05",
    "dateKey": "01-05",
    "title": "St. John Neumann",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John Neumann served faithfully in small, quiet ways. What small, unnoticed thing you do for our family touches my heart? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John Neumann served faithfully in small, quiet ways. What small, unnoticed thing you do for my parish or community touches my heart? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-06",
    "dateKey": "01-06",
    "title": "Traditional Epiphany of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Traditional Epiphany Date (Observed in the Philippines on Sunday between Jan 2–8)",
    "coupleQuestion": {
      "en": "Like the Magi offering gold, frankincense, and myrrh, what gift of myself do I want to offer you more generously this year? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Like the Magi offering gold, frankincense, and myrrh, what gift of my heart, time, or presence do I feel called to offer more generously to the people I serve and my dialogue community this year? HDIFAT?"
    }
  },
  {
    "id": "fixed:01-07",
    "dateKey": "01-07",
    "title": "St. Raymond of Penyafort",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Raymond guided souls toward mercy and reconciliation. Is there a small hurt between us I have been holding onto instead of releasing? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Raymond guided souls toward mercy and reconciliation. Is there a small hurt between us I have been holding onto instead of releasing? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-08",
    "dateKey": "01-08",
    "title": "St. Severinus of Noricum",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When life feels uncertain or chaotic around us, how do I experience your steady presence? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When life feels uncertain or chaotic around us, how do I experience your steady presence? WAMFAMA?"
    }
  },
  {
    "id": "fixed:01-09",
    "dateKey": "01-09",
    "title": "Feast of the Black Nazarene (Traslación, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Devotion · Traslación of Nuestro Padre Jesús Nazareno",
    "coupleQuestion": {
      "en": "Looking at Christ carrying His cross, what \"cross\" or heavy burden am I carrying right now that I want to let you share with me? HDIFTYT?",
      "taglish": "Sa pagtingin kay Hesus Nazareno na pasan ang Kanyang Krus, anong \"krus\" o mabigat na dinadala ko ngayon ang nais kong ipagkatiwala at ibahagi sa iyo? HDIFTYT?",
      "ceb": "Sa pagtan-aw kang Hesus Nazareno nga nagpas-an sa Iyang Krus, unsang mabug-at nga \"krus\" ang akong gipas-an karon nga buot kong ipaambit kanimo? HDIFTYT?",
      "hil": "Sa pagtan-aw kay Hesus Nazareno nga nagapas-an sang Iya Krus, ano nga mabug-at nga \"krus\" ang akon ginadala subong nga gusto ko ipaambit sa imo? HDIFTYT?",
      "bik": "Sa paghiling ki Hesus Nazareno na nagpapasan kan Saiyang Krus, anong mabigat na \"krus\" an dara ko ngonyan na boot kong ipaambit saimo? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Looking at Christ carrying His Cross in the Traslación, what heavy pastoral \"cross\" or quiet burden am I carrying right now that I want to share honestly with someone I trust (or place before Jesus)? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-10",
    "dateKey": "01-10",
    "title": "St. Gregory of Nyssa",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one way our marriage has matured spiritually since our original WWME Weekend? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one way my priestly or consecrated vocation has matured spiritually since our original WWME Weekend? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-11",
    "dateKey": "01-11",
    "title": "St. Paulinus of Aquileia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When was the last time we laughed together until our hearts felt completely light? WAMF recalling that moment?"
    },
    "priestReligiousQuestion": {
      "en": "When was the last time we laughed together until our hearts felt completely light? WAMF recalling that moment?"
    }
  },
  {
    "id": "fixed:01-12",
    "dateKey": "01-12",
    "title": "St. Marguerite Bourgeoys",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What tradition in our \"little church\" (our home) gives me the greatest sense of belonging? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What tradition in our \"little church\" (my rectory or community) gives me the greatest sense of belonging? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-13",
    "dateKey": "01-13",
    "title": "St. Hilary of Poitiers",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Hilary stood firm in truth even when it was difficult. When is it hardest for me to be completely honest with you about my feelings? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Hilary stood firm in truth even when it was difficult. When is it hardest for me to be completely honest with you about my feelings? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-14",
    "dateKey": "01-14",
    "title": "St. Felix of Nola",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "In what area of our daily routine do I feel most in sync with you right now? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "In what area of our daily routine do I feel most in sync with you right now? WAMFAMA?"
    }
  },
  {
    "id": "fixed:01-15",
    "dateKey": "01-15",
    "title": "St. Paul the Hermit",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the balance between my need for quiet personal space and our time together as a couple? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the balance between my need for quiet personal space and our time together in my vocation and community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-16",
    "dateKey": "01-16",
    "title": "St. Marcellus I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one symptom of disillusionment (like taking each other for granted or busyness) that I need to guard against this month? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one symptom of disillusionment (like taking each other for granted or busyness) that I need to guard against this month? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-17",
    "dateKey": "01-17",
    "title": "St. Anthony the Abbot",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Anthony let go of worldly distractions to seek God. What distraction (screens, work, worries) most steals my attention from you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Anthony let go of worldly distractions to seek God. What distraction (screens, work, worries) most steals my attention from you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-18",
    "dateKey": "01-18",
    "title": "Week of Prayer for Christian Unity Begins",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Unity begins in our own home. When do I feel most \"one in heart and mind\" with you? WAMF recalling a recent time?"
    },
    "priestReligiousQuestion": {
      "en": "Unity begins in our own home. When do I feel most \"one in heart and mind\" with you? WAMF recalling a recent time?"
    }
  },
  {
    "id": "fixed:01-19",
    "dateKey": "01-19",
    "title": "St. Macarius of Egypt",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What part of my own personality still surprises or challenges me in our marriage? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What part of my own personality still surprises or challenges me in my priestly or consecrated vocation? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-20",
    "dateKey": "01-20",
    "title": "Sts. Fabian & Sebastian",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Sebastian showed courage under pressure. When have I felt most proud of your courage and strength? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Sebastian showed courage under pressure. When have I felt most proud of your courage and strength? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-21",
    "dateKey": "01-21",
    "title": "St. Agnes",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Agnes remained fiercely faithful to her Beloved. What does \"faithfulness in the little things\" mean to me in our marriage today? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Agnes remained fiercely faithful to her Beloved. What does \"faithfulness in the little things\" mean to me in my priestly or consecrated vocation today? HDIFAT?"
    }
  },
  {
    "id": "fixed:01-22",
    "dateKey": "01-22",
    "title": "St. Vincent of Saragossa",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we face an unexpected inconvenience or setback together? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we face an unexpected inconvenience or setback together? WAMFAMA?"
    }
  },
  {
    "id": "fixed:01-23",
    "dateKey": "01-23",
    "title": "St. Marianne Cope",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Mother Marianne served with tenderness and joy. When did I last feel your tenderness toward me? HDIF recalling that moment?"
    },
    "priestReligiousQuestion": {
      "en": "Mother Marianne served with tenderness and joy. When did I last feel your tenderness toward me? HDIF recalling that moment?"
    }
  },
  {
    "id": "fixed:01-24",
    "dateKey": "01-24",
    "title": "St. Francis de Sales",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "Known for gentleness in communication, St. Francis de Sales reminds us to speak with love. What listening pattern of mine makes it harder for me to truly hear your heart? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Known for gentleness in communication, St. Francis de Sales reminds us to speak with love. What listening pattern of mine makes it harder for me to truly hear your heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-25",
    "dateKey": "01-25",
    "title": "Conversion of St. Paul",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Paul's heart was transformed by encountering Christ. How has our daily dialogue transformed a blind spot in my heart? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Paul's heart was transformed by encountering Christ. How has our daily dialogue transformed a blind spot in my heart? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-26",
    "dateKey": "01-26",
    "title": "Sts. Timothy & Titus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Who is a couple or priest who has mentored or inspired our marriage, and what about them moves me? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Who is a couple or priest who has mentored or inspired my priestly or consecrated vocation, and what about them moves me? HDIFAT?"
    }
  },
  {
    "id": "fixed:01-27",
    "dateKey": "01-27",
    "title": "St. Angela Merici",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Angela urged her followers to adapt to the signs of the times with love. What change in our current season of life am I still adjusting to? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Angela urged her followers to adapt to the signs of the times with love. What change in our current season of life am I still adjusting to? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-28",
    "dateKey": "01-28",
    "title": "St. Thomas Aquinas",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Sometimes I live too much \"in my head\" rather than in my heart. What helps me move from analyzing to truly feeling with you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Sometimes I live too much \"in my head\" rather than in my heart. What helps me move from analyzing to truly feeling with you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:01-29",
    "dateKey": "01-29",
    "title": "St. Gildas the Wise",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one habit I have that I suspect frustrates you, and what do I feel when I think about changing it for us? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one habit I have that I suspect frustrates you, and what do I feel when I think about changing it for us? HDIFTYT?"
    }
  },
  {
    "id": "fixed:01-30",
    "dateKey": "01-30",
    "title": "St. Hyacinth Mariscotti",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we currently handle our finances and material needs? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we currently handle our finances and material needs? WAMFAMA?"
    }
  },
  {
    "id": "fixed:01-31",
    "dateKey": "01-31",
    "title": "St. John Bosco",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "Don Bosco lived with infectious joy and care for the young. How can we bring more playfulness and joy into our home this week? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Don Bosco lived with infectious joy and care for the young. How can we bring more playfulness and joy into my rectory or community this week? HDIFAT?"
    }
  },
  {
    "id": "fixed:02-01",
    "dateKey": "02-01",
    "title": "St. Brigid of Kildare",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Brigid was famed for hospitality. How do I feel about the warmth and welcome people experience when they enter our home? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Brigid was famed for hospitality. How do I feel about the warmth and welcome people experience when they enter my rectory or community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-02",
    "dateKey": "02-02",
    "title": "Feast of the Presentation of the Lord · 2026 Vatican Decree of Recognition of WWME",
    "category": "wwme_milestone",
    "liturgicalNote": "WWME Milestone · Feast of the Presentation & World Day for Consecrated Life",
    "coupleQuestion": {
      "en": "Jesus was presented as a light to the nations, and on this feast WWME was formally recognized by the Vatican as an international association of the faithful. What does being part of the WWME mission mean to my heart today? HDIFAMA?",
      "taglish": "Sa kapistahang ito ng Presentasyon ng Panginoon at anibersaryo ng 2026 Vatican Recognition ng WWME, ano ang kahulugan sa puso ko ng pagiging bahagi ng misyon ng WWME ngayon? HDIFAMA?",
      "ceb": "Niining kapistahan sa Presentasyon sa Ginoo ug anibersaryo sa 2026 Vatican Recognition sa WWME, unsa ang kahulogan sa akong kasingkasing nga mahimong kabahin sa misyon sa WWME karon? HDIFAMA?",
      "hil": "Sa sini nga kapiestahan sang Presentasyon sang Ginoo kag anibersaryo sang 2026 Vatican Recognition sang WWME, ano ang kahulugan sa akon tagipusuon sang pagin kabahin sang misyon sang WWME subong? HDIFAMA?",
      "bik": "Sa kapistahan na ini kan Presentasyon kan Kagurangnan asin anibersaryo kan 2026 Vatican Recognition kan WWME, ano an kahulugan sa puso ko kan pagigin parte kan misyon kan WWME ngonyan? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On this Feast of the Presentation, World Day for Consecrated Life, and anniversary of the 2026 Vatican Decree recognizing WWME, what does belonging to the WWME family mean to my priestly or consecrated heart today? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-03",
    "dateKey": "02-03",
    "title": "St. Blaise",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "On this day of the blessing of throats, what loving words have I been meaning to speak to you but kept silent? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "On this day of the blessing of throats, what loving words have I been meaning to speak to you but kept silent? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-04",
    "dateKey": "02-04",
    "title": "St. John de Britto",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we pray together as a couple—does it feel natural, vulnerable, or something I want to grow in? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we pray with my community or dialogue partner—does it feel natural, vulnerable, or something I want to grow in? WAMFAMA?"
    }
  },
  {
    "id": "fixed:02-05",
    "dateKey": "02-05",
    "title": "St. Agatha",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Agatha stood firm in dignity. How do you make me feel respected and cherished as a person? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Agatha stood firm in dignity. How do you make me feel respected and cherished as a person? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-06",
    "dateKey": "02-06",
    "title": "St. Paul Miki & Companions (including St. Pedro Bautista, PH missionary)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "These martyrs witnessed to Christ with total self-gift. When have I felt you sacrifice your own comfort for my good? HDIF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "These martyrs witnessed to Christ with total self-gift. When have I felt you sacrifice your own comfort for my good? HDIF recalling that?"
    }
  },
  {
    "id": "fixed:02-07",
    "dateKey": "02-07",
    "title": "Bl. Pius IX",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one promise from our wedding vows that feels especially alive for me right now? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one promise from my ordination or religious profession vows that feels especially alive in my heart right now? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-08",
    "dateKey": "02-08",
    "title": "St. Josephine Bakhita",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Josephine forgave her captors and found freedom in God's love. What childhood hurt or past wound still affects how I receive your love? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Josephine forgave her captors and found freedom in God's love. What childhood hurt or past wound still affects how I receive your love? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-09",
    "dateKey": "02-09",
    "title": "St. Apollonia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I am physically tired or unwell, how do I feel about letting you take care of me? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When I am physically tired or unwell, how do I feel about letting you take care of me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:02-10",
    "dateKey": "02-10",
    "title": "St. Scholastica",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Scholastica prayed for a storm just to spend one more night talking with her brother St. Benedict. When do I most long to slow down and just linger in conversation with you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Scholastica prayed for a storm just to spend one more night talking with her brother St. Benedict. When do I most long to slow down and just linger in conversation with you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-11",
    "dateKey": "02-11",
    "title": "Our Lady of Lourdes (World Day of the Sick)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What area of my heart, mind, or body feels most in need of God's healing touch right now? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What area of my heart, mind, or body feels most in need of God's healing touch right now? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-12",
    "dateKey": "02-12",
    "title": "St. Julian the Hospitaller",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we support our extended families and relatives? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we support my family of origin and wider community? WAMFAMA?"
    }
  },
  {
    "id": "fixed:02-13",
    "dateKey": "02-13",
    "title": "St. Catherine de' Ricci",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I look at our wedding rings or a sacred symbol in our home, what emotion rises in me? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When I look at my chalice, stole, cross, or religious habit—the sacred signs of my vocation—what emotion rises in my heart today? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-14",
    "dateKey": "02-14",
    "title": "Sts. Cyril & Methodius (St. Valentine's Day)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Beyond flowers or romance, what makes me feel most deeply chosen by you today? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Beyond external affirmation or busyness, what makes me feel most deeply chosen and loved by God and my community today? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-15",
    "dateKey": "02-15",
    "title": "St. Claude La Colombière",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Claude was a gentle spiritual confidant. When do I feel safest opening my most vulnerable feelings to you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Claude was a gentle spiritual confidant. When do I feel safest opening my most vulnerable feelings to you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-16",
    "dateKey": "02-16",
    "title": "St. Juliana of Nicomedia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one dream I had for our marriage when we were first dating that I still want to pursue with you? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one dream I had for my priestly or consecrated vocation when I first discerned my vocation that I still want to pursue with you? WAMFAMA?"
    }
  },
  {
    "id": "fixed:02-17",
    "dateKey": "02-17",
    "title": "Seven Holy Founders of the Servite Order",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "They left behind rivalry to build a community of peace. How do I feel about the way we handle disagreements when they arise? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "They left behind rivalry to build a community of peace. How do I feel about the way we handle disagreements when they arise? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-18",
    "dateKey": "02-18",
    "title": "St. Bernadette Soubirous",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Bernadette was simple, honest, and humble. What quality in you draws me to be a humbler, better person? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Bernadette was simple, honest, and humble. What quality in you draws me to be a humbler, better person? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-19",
    "dateKey": "02-19",
    "title": "St. Conrad of Piacenza",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about our physical and sexual intimacy right now? WAMF sharing this with you?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about living out my vow or promise of celibacy in a warm, life-giving, and relationally close way right now? WAMF sharing this?"
    }
  },
  {
    "id": "fixed:02-20",
    "dateKey": "02-20",
    "title": "Sts. Francisco & Jacinta Marto",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "These children prayed fervently for sinners and peace. Who in our family or circle of friends do I feel called to pray for together with you? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "These children prayed fervently for sinners and peace. Who in my parish or community or circle of friends do I feel called to pray for together with you? HDIFAT?"
    }
  },
  {
    "id": "fixed:02-21",
    "dateKey": "02-21",
    "title": "St. Peter Damian",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one \"married-single\" activity or habit of mine that sometimes pulls me away from us? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one \"ordained single\" or overly self-reliant habit of mine that sometimes pulls me away from authentic closeness with those I love and serve? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-22",
    "dateKey": "02-22",
    "title": "Chair of St. Peter",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Peter was a flawed man whom Jesus still entrusted with leadership. How do I feel about my own imperfections when I try to lead or serve our family? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Peter was a flawed man whom Jesus still entrusted with leadership. How do I feel about my own imperfections when I try to lead or serve my parish or community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-23",
    "dateKey": "02-23",
    "title": "St. Polycarp",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "At age 86, St. Polycarp said Christ had never done him wrong. Looking back over our years together, what makes me most grateful for God's faithfulness to us? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "At age 86, St. Polycarp said Christ had never done him wrong. Looking back over our years together, what makes me most grateful for God's faithfulness to us? WAMFAMA?"
    }
  },
  {
    "id": "fixed:02-24",
    "dateKey": "02-24",
    "title": "St. Matthias (Traditional) / St. Ethelbert",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we make big decisions together—do I feel heard and valued? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we make big decisions together—do I feel heard and valued? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-25",
    "dateKey": "02-25",
    "title": "St. Walburga",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one thing about my appearance or aging body that I feel sensitive about, and how do I feel sharing that with you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one thing about my health, energy, or aging body that I feel sensitive about, and how do I feel sharing that honestly with someone close to me? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-26",
    "dateKey": "02-26",
    "title": "St. Alexander of Alexandria",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When you share a feeling that I find uncomfortable or hard to accept, what happens inside me? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When you share a feeling that I find uncomfortable or hard to accept, what happens inside me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:02-27",
    "dateKey": "02-27",
    "title": "St. Gregory of Narek",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Gregory wrote prayers from the depths of human longing. What is my deepest longing for our marriage right now? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Gregory wrote prayers from the depths of human longing. What is my deepest longing for my priestly or consecrated vocation right now? HDIFTYT?"
    }
  },
  {
    "id": "fixed:02-28",
    "dateKey": "02-28",
    "title": "St. Romanus of Condat",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about our commitment to our 10 & 10 daily dialogue this past month? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about our commitment to our 10 & 10 daily dialogue this past month? HDIFAMA?"
    }
  },
  {
    "id": "fixed:02-29",
    "dateKey": "02-29",
    "title": "Extra Day of Grace",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "God has gifted us one extra day this year. If we had 24 hours with zero obligations, how would I most want to spend it with you? WAMF imagining that?"
    },
    "priestReligiousQuestion": {
      "en": "God has gifted us one extra day this year. If we had 24 hours with zero obligations, how would I most want to spend it with you? WAMF imagining that?"
    }
  },
  {
    "id": "fixed:03-01",
    "dateKey": "03-01",
    "title": "St. David of Wales",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. David's last words were, \"Be joyful, keep the faith, and do the little things.\" What little act of love from me can brighten your week? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. David's last words were, \"Be joyful, keep the faith, and do the little things.\" What little act of love from me can brighten your week? HDIFAT?"
    }
  },
  {
    "id": "fixed:03-02",
    "dateKey": "03-02",
    "title": "St. Agnes of Bohemia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What worldly standard of \"success\" or \"happiness\" most tempts or pressures me right now? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What worldly standard of \"success\" or \"happiness\" most tempts or pressures me right now? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-03",
    "dateKey": "03-03",
    "title": "St. Katharine Drexel",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Katharine used her wealth to serve the poor. How do I feel about how generous we are with our time, talent, and treasure? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Katharine used her wealth to serve the poor. How do I feel about how generous we are with our time, talent, and treasure? HDIFAMA?"
    }
  },
  {
    "id": "fixed:03-04",
    "dateKey": "03-04",
    "title": "St. Casimir",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Casimir chose purity of heart over worldly ambition. What helps me guard the purity and tenderness of our love? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Casimir chose purity of heart over worldly ambition. What helps me guard the purity and tenderness of our love? WAMFAMA?"
    }
  },
  {
    "id": "fixed:03-05",
    "dateKey": "03-05",
    "title": "St. John Joseph of the Cross",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When life feels heavy or routine, what reminds me of the \"divine energy of love\" within us? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "When life feels heavy or routine, what reminds me of the \"divine energy of love\" within us? HDIFAT?"
    }
  },
  {
    "id": "fixed:03-06",
    "dateKey": "03-06",
    "title": "St. Colette",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when I notice myself trying to \"fix\" or change you instead of celebrating our differences? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when I notice myself trying to \"fix\" or change you instead of celebrating our differences? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-07",
    "dateKey": "03-07",
    "title": "Sts. Perpetua & Felicity",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "These two mothers supported each other in immense trial. How have you supported me in a moment when I felt weak or afraid? WAMF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "These two mothers supported each other in immense trial. How have you supported me in a moment when I felt weak or afraid? WAMF recalling that?"
    }
  },
  {
    "id": "fixed:03-08",
    "dateKey": "03-08",
    "title": "St. John of God",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John dedicated his life to caring for the sick and broken. How do I feel when I see you hurting and I cannot immediately fix the pain? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. John dedicated his life to caring for the sick and broken. How do I feel when I see you hurting and I cannot immediately fix the pain? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-09",
    "dateKey": "03-09",
    "title": "St. Frances of Rome",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "A devoted wife and mother, St. Frances balanced family life and deep prayer. How do I feel about the balance between my responsibilities and my prayer life? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "A devoted wife and mother, St. Frances balanced family life and deep prayer. How do I feel about the balance between my responsibilities and my prayer life? HDIFAMA?"
    }
  },
  {
    "id": "fixed:03-10",
    "dateKey": "03-10",
    "title": "St. John Ogilvie",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one area of our relationship where I want to risk trusting you more deeply? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one area of my closest relationships where I want to risk trusting you more deeply? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-11",
    "dateKey": "03-11",
    "title": "St. Eulogius of Cordoba · WWME Vatican Recognition Milestone (Mar 11–12)",
    "category": "wwme_milestone",
    "liturgicalNote": "WWME Milestone · Remembering Vatican Recognition & Papal Audience (Mar 11–12)",
    "coupleQuestion": {
      "en": "When we miss our daily dialogue for a few days, what do I notice happening inside me? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "As WWME recalls our historic March 11–12 Vatican recognition and Papal Audience, when I miss my daily 10/10 Dialogue or Scripture reflection for a few days, what do I notice happening inside my heart? WAMFAMA?"
    }
  },
  {
    "id": "fixed:03-12",
    "dateKey": "03-12",
    "title": "St. Maximilian of Tebessa · WWME Papal Audience Milestone (Mar 11–12)",
    "category": "wwme_milestone",
    "liturgicalNote": "WWME Milestone · Remembering Papal Audience & Church Blessing (Mar 11–12)",
    "coupleQuestion": {
      "en": "What boundary do I need to set in my work or schedule to protect our \"prime time\" as a couple? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "What healthy boundary do I need to set in my ministry schedule right now to protect my \"prime time\" for prayer, rest, and life-giving relationships? HDIFAT?"
    }
  },
  {
    "id": "fixed:03-13",
    "dateKey": "03-13",
    "title": "St. Euphrasia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we express affection (touch, hugs, kisses, holding hands) in our everyday life? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way I express and receive healthy warmth, gratitude, and fraternal affection in my daily life? WAMFAMA?"
    }
  },
  {
    "id": "fixed:03-14",
    "dateKey": "03-14",
    "title": "St. Matilda",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Matilda endured family misunderstandings with patience. How do I feel when family tensions or in-law dynamics affect us? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Matilda endured family misunderstandings with patience. How do I feel when parish, rectory, or family tensions affect my peace of heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-15",
    "dateKey": "03-15",
    "title": "St. Louise de Marillac",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "A wife, mother, and co-founder of the Daughters of Charity, St. Louise knew anxiety and overwork. When I am overwhelmed, how do I most need you to respond to me? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "A wife, mother, and co-founder of the Daughters of Charity, St. Louise knew anxiety and overwork. When I am overwhelmed, how do I most need you to respond to me? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-16",
    "dateKey": "03-16",
    "title": "St. Heribert of Cologne",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one quality I admired in you when we first met that still moves my heart today? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one quality I first fell in love with in Christ and in my vocation that still moves my heart today? WAMFAMA?"
    }
  },
  {
    "id": "fixed:03-17",
    "dateKey": "03-17",
    "title": "St. Patrick",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Patrick prayed \"Christ with me, Christ before me, Christ behind me.\" Where did I see Christ in you this past week? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Patrick prayed \"Christ with me, Christ before me, Christ behind me.\" Where did I see Christ in you this past week? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-18",
    "dateKey": "03-18",
    "title": "St. Cyril of Jerusalem",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about how we pass on our Catholic faith and values to our children or the younger generation? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about how I pass on a living, joyful Catholic faith to families and the younger generation? HDIFAMA?"
    }
  },
  {
    "id": "fixed:03-19",
    "dateKey": "03-19",
    "title": "Solemnity of St. Joseph, Spouse of the Blessed Virgin Mary",
    "category": "major_solemnity",
    "liturgicalNote": "Universal Solemnity · Patron of the Universal Church & Spiritual Fathers",
    "coupleQuestion": {
      "en": "St. Joseph loved Mary with quiet, protective, selfless fidelity. How do I experience your quiet, faithful love in our marriage? WAMF as I write this to you?",
      "taglish": "Minahal ni San Jose si Maria nang may tahimik, mapag-aruga, at tapat na pagmamahal. Paano ko nararanasan ang iyong tahimik at tapat na pagmamahal sa ating pagsasama? WAMF habang isinusulat ko ito?",
      "ceb": "Gihigugma ni San Jose si Maria uban sa hilom, mapanalipdanon, ug matinud-anong gugma. Giunsa nako pagbati ang imong hilom ug matinud-anong gugma sa atong kaminyoon? WAMF samtang nagsulat ako niini?",
      "hil": "Ginhigugma ni San Jose si Maria nga may malinong kag matutom nga pagpalangga. Paano ko mabatyagan ang imo malinong kag matutom nga gugma sa aton pag-updanay? WAMF samtang ginasulat ko ini?",
      "bik": "Namotan ni San Jose si Maria nin may silensyo, mapag-ataman, asin maimbod na pagkamoot. Pano ko namamatean an saimong silensyo asin maimbod na pagkamoot sa satuyang pag-ibahan? WAMF mantang isinusurat ko ini?"
    },
    "priestReligiousQuestion": {
      "en": "St. Joseph loved and protected the Holy Family with quiet, selfless fidelity. How do I experience God calling me to quiet, faithful spiritual fatherhood or selfless service in my community today? WAMF as I write this?"
    }
  },
  {
    "id": "fixed:03-20",
    "dateKey": "03-20",
    "title": "St. Cuthbert",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one simple pleasure we share (a meal, a walk, coffee) that makes me feel deeply close to you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one simple pleasure we share (a meal, a walk, coffee) that makes me feel deeply close to you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:03-21",
    "dateKey": "03-21",
    "title": "St. Nicholas of Flüe",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Nicholas was a married peacemaker who sought God's will deeply. When was a time you brought peace into my anxious heart? WAMF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "St. Nicholas was a married peacemaker who sought God's will deeply. When was a time you brought peace into my anxious heart? WAMF recalling that?"
    }
  },
  {
    "id": "fixed:03-22",
    "dateKey": "03-22",
    "title": "St. Lea of Rome",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when I think about growing old together with you? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when I imagine growing older in my priestly or consecrated vocation? WAMFAMA?"
    }
  },
  {
    "id": "fixed:03-23",
    "dateKey": "03-23",
    "title": "St. Turibius of Mogrovejo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Turibius walked thousands of miles to reach forgotten souls. Who in our WWME community or parish do I feel nudged to reach out to? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Turibius walked thousands of miles to reach forgotten souls. Who in our WWME community or parish do I feel nudged to reach out to? HDIFAT?"
    }
  },
  {
    "id": "fixed:03-24",
    "dateKey": "03-24",
    "title": "St. Oscar Romero",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Romero spoke with courage for the voiceless. Is there a truth in my heart I have been afraid to voice to you out of fear of conflict? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Romero spoke with courage for the voiceless. Is there a truth in my heart I have been afraid to voice to you out of fear of conflict? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-25",
    "dateKey": "03-25",
    "title": "Solemnity of the Annunciation of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Solemnity of the Lord",
    "coupleQuestion": {
      "en": "Mary said \"Fiat\"—\"Let it be done to me according to your word.\" Where is God asking us as a couple to say a fresh, trusting \"Yes\" right now? HDIFAT?",
      "taglish": "Sinabi ni Maria ang \"Fiat\"—\"Maganap nawa sa akin ayon sa Iyong salita.\" Saan tayo hinihikayat ng Diyos bilang mag-asawa na magsabi ng bago at may tiwalang \"Oo\" ngayon? HDIFAT?",
      "ceb": "Miingon si Maria og \"Fiat\"—\"Matuman unta kanako sumala sa Imong pulong.\" Asa kita gidapit sa Diyos isip magtiayon sa pagsulti og bag-o ug masaligong \"Oo\" karon? HDIFAT?",
      "hil": "Nagsiling si Maria sing \"Fiat\"—\"Matuman unta sa akon suno sa Imo pulong.\" Diin kita ginahagad sang Diyos subong mag-asawa nga magsiling sing bag-o nga \"Huo\" subong? HDIFAT?",
      "bik": "Nagsabi si Maria nin \"Fiat\"—\"Mangyari logod sakuya susog sa Saimong tataramon.\" Sain kita inaapod kan Diyos bilang mag-agom na magsabi nin bagong \"Iyo\" ngonyan? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Mary said \"Fiat\"—\"Let it be done to me according to your word.\" Where is God inviting me to say a fresh, trusting \"Yes\" in my priestly or consecrated vocation right now? HDIFAT?"
    }
  },
  {
    "id": "fixed:03-26",
    "dateKey": "03-26",
    "title": "St. Ludger",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one habit of gratitude I want to practice more toward you each day? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one habit of gratitude I want to practice more toward you each day? HDIFAMA?"
    }
  },
  {
    "id": "fixed:03-27",
    "dateKey": "03-27",
    "title": "St. Rupert of Salzburg",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when I compare our marriage to other couples—does it bring gratitude, envy, or pressure? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when I compare my priestly or consecrated vocation to other priests, religious, or communities—does it bring gratitude, envy, or pressure? HDIFTYT?"
    }
  },
  {
    "id": "fixed:03-28",
    "dateKey": "03-28",
    "title": "St. Stephen Harding",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What does it feel like for me to know that we don't have to walk our marriage journey alone, that we have a community praying for us? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What does it feel like for me to know that we don't have to walk my priestly or consecrated journey alone, that we have a community praying for us? WAMFAMA?"
    }
  },
  {
    "id": "fixed:03-29",
    "dateKey": "03-29",
    "title": "St. Gladys",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When was the last time I truly paused to savor a moment with you without rushing to the next task? HDIF recalling it?"
    },
    "priestReligiousQuestion": {
      "en": "When was the last time I truly paused to savor a moment with you without rushing to the next task? HDIF recalling it?"
    }
  },
  {
    "id": "fixed:03-30",
    "dateKey": "03-30",
    "title": "St. John Climacus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John wrote The Ladder of Divine Ascent. What is one small \"step up\" I want to take in loving you better this week? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John wrote The Ladder of Divine Ascent. What is one small \"step up\" I want to take in loving you better this week? HDIFAMA?"
    }
  },
  {
    "id": "fixed:03-31",
    "dateKey": "03-31",
    "title": "St. Benjamin",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one thing I want to thank you for from this month of March? WAMF writing this to you?"
    },
    "priestReligiousQuestion": {
      "en": "What is one thing I want to thank you for from this month of March? WAMF writing this to you?"
    }
  },
  {
    "id": "fixed:04-01",
    "dateKey": "04-01",
    "title": "St. Hugh of Grenoble",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Hugh struggled with scrupulosity and self-doubt. Where do I struggle most with feeling \"not good enough\" as a spouse? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Hugh struggled with scrupulosity and self-doubt. Where do I struggle most with feeling \"not good enough\" as a priest or religious? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-02",
    "dateKey": "04-02",
    "title": "St. Pedro Calungsod (PH Memorial) & St. Francis of Paola",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Feast · Young Visayan Catechist & Martyr",
    "coupleQuestion": {
      "en": "Young Visayan martyr San Pedro Calungsod stayed faithfully beside Fr. Diego de San Vitores even unto death. What does \"staying by each other's side in bad times and in sickness\" feel like in my heart today? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Young Visayan martyr San Pedro Calungsod stayed faithfully beside Fr. Diego de San Vitores even unto death. What does staying faithfully beside my brother priests, religious community, and flock in difficult times feel like in my heart today? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-03",
    "dateKey": "04-03",
    "title": "St. Richard of Chichester",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Richard prayed to know Christ more clearly, love Him more dearly, and follow Him more nearly. How can I get to know you more clearly in this season of our lives? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Richard prayed to know Christ more clearly, love Him more dearly, and follow Him more nearly. How can I get to know you more clearly in this season of our lives? HDIFAT?"
    }
  },
  {
    "id": "fixed:04-04",
    "dateKey": "04-04",
    "title": "St. Isidore of Seville",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of the internet and technology—how do I feel about the way phones and screens affect our closeness at home? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of the internet and technology—how do I feel about the way phones and screens affect our closeness at home? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-05",
    "dateKey": "04-05",
    "title": "St. Vincent Ferrer",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when I receive constructive feedback or gentle confrontation from you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when I receive constructive feedback or gentle confrontation from you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-06",
    "dateKey": "04-06",
    "title": "St. Juliana of Cornillon",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Juliana had a deep love for the Eucharist. How do I feel when we attend Mass and receive Holy Communion together? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Juliana had a deep love for the Eucharist. How do I feel when we attend Mass and receive Holy Communion together? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-07",
    "dateKey": "04-07",
    "title": "St. John Baptist de la Salle",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of teachers—what is the greatest life lesson you have taught me simply by being who you are? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of teachers—what is the greatest life lesson you have taught me simply by being who you are? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-08",
    "dateKey": "04-08",
    "title": "St. Julie Billiart",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Julie often exclaimed, \"How good is the good God!\" Where have I seen God's goodness shining in our marriage lately? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Julie often exclaimed, \"How good is the good God!\" Where have I seen God's goodness shining in my priestly or consecrated vocation lately? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-09",
    "dateKey": "04-09",
    "title": "St. Casilda of Toledo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Casilda showed quiet mercy to prisoners. When was a time you showed me mercy when I didn't feel I deserved it? WAMF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "St. Casilda showed quiet mercy to prisoners. When was a time you showed me mercy when I didn't feel I deserved it? WAMF recalling that?"
    }
  },
  {
    "id": "fixed:04-10",
    "dateKey": "04-10",
    "title": "St. Magdalene of Canossa",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we share household chores and daily responsibilities? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way daily chores, pastoral duties, and community responsibilities are shared where I live? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-11",
    "dateKey": "04-11",
    "title": "St. Stanislaus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one conviction or value we share that anchors our marriage when the world pulls in another direction? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one conviction or value we share that anchors my priestly or consecrated vocation when the world pulls in another direction? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-12",
    "dateKey": "04-12",
    "title": "St. Teresa of the Andes",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Though young, St. Teresa radiated joy in God. What brings me the purest joy in our relationship right now? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Though young, St. Teresa radiated joy in God. What brings me the purest joy in my closest relationships right now? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-13",
    "dateKey": "04-13",
    "title": "St. Martin I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I feel misunderstood by you, what is my usual reaction (shutting down, defending, getting angry), and what am I really feeling underneath? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "When I feel misunderstood by you, what is my usual reaction (shutting down, defending, getting angry), and what am I really feeling underneath? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-14",
    "dateKey": "04-14",
    "title": "St. Lydwina of Schiedam",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Lydwina endured chronic pain with grace. How do I feel about our mortality and the thought of one day being separated by death? WAMF sharing this with you?"
    },
    "priestReligiousQuestion": {
      "en": "St. Lydwina endured chronic pain with grace. How do I feel about my own vulnerability, mortality, and letting others care for me? WAMF sharing this?"
    }
  },
  {
    "id": "fixed:04-15",
    "dateKey": "04-15",
    "title": "St. Damien of Molokai (optional) / Bl. Caesar de Bus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we serve others together—does it draw us closer as a couple? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we serve others together—does it draw us closer in my vocation and community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-16",
    "dateKey": "04-16",
    "title": "St. Benedict Joseph Labre",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Benedict lived simply and detached from possessions. What material worry or desire currently weighs on my heart? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Benedict lived simply and detached from possessions. What material worry or desire currently weighs on my heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-17",
    "dateKey": "04-17",
    "title": "St. Kateri Tekakwitha (optional) / St. Robert of Chaise-Dieu",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the beauty of nature or quiet retreats as a space to reconnect with you and God? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the beauty of nature or quiet retreats as a space to reconnect with you and God? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-18",
    "dateKey": "04-18",
    "title": "Bl. James Oldo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one memory from our original WWME Weekend that still warms my heart? HDIF recalling it?"
    },
    "priestReligiousQuestion": {
      "en": "What is one memory from our original WWME Weekend that still warms my heart? HDIF recalling it?"
    }
  },
  {
    "id": "fixed:04-19",
    "dateKey": "04-19",
    "title": "St. Leo IX",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "How do I feel about my relationship with our parish priest or WWME community priest, and how we support Holy Orders? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about my brotherhood or sisterhood with fellow priests and religious—and how WWME couples love and support us? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-20",
    "dateKey": "04-20",
    "title": "St. Agnes of Montepulciano",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When was the last time I asked you to forgive me, and what did I feel when you responded? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When was the last time I asked you to forgive me, and what did I feel when you responded? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-21",
    "dateKey": "04-21",
    "title": "St. Anselm",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Anselm spoke of \"faith seeking understanding.\" What is one thing about you that I still don't fully understand, yet want to embrace with love? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Anselm spoke of \"faith seeking understanding.\" What is one thing about you that I still don't fully understand, yet want to embrace with love? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-22",
    "dateKey": "04-22",
    "title": "St. Adalbert of Prague",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one dream for our family's future that excites me—and one part of it that makes me nervous? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one dream for my parish or community's future that excites me—and one part of it that makes me nervous? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-23",
    "dateKey": "04-23",
    "title": "St. George",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What \"dragon\" (fear, bad habit, or stress) am I battling right now where I need your prayers and encouragement? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What \"dragon\" (fear, bad habit, or stress) am I battling right now where I need your prayers and encouragement? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-24",
    "dateKey": "04-24",
    "title": "St. Fidelis of Sigmaringen",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Fidelity is a daily decision. What choice did I make this week to actively love you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Fidelity is a daily decision. What choice did I make this week to actively love you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-25",
    "dateKey": "04-25",
    "title": "St. Mark the Evangelist",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Mark's Gospel moves swiftly and directly to Jesus' actions. What action of love from you speaks louder than words to me? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Mark's Gospel moves swiftly and directly to Jesus' actions. What action of love from you speaks louder than words to me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-26",
    "dateKey": "04-26",
    "title": "Our Lady of Good Counsel",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When we face a difficult crossroads, how do I feel about how we seek God's counsel together? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "When we face a difficult crossroads, how do I feel about how we seek God's counsel together? HDIFAT?"
    }
  },
  {
    "id": "fixed:04-27",
    "dateKey": "04-27",
    "title": "St. Zita",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patroness of domestic workers—how do I feel about the unseen labor that keeps our home running smoothly? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patroness of domestic workers—how do I feel about the unseen labor that keeps my rectory or community running smoothly? HDIFAMA?"
    }
  },
  {
    "id": "fixed:04-28",
    "dateKey": "04-28",
    "title": "St. Peter Chanel & St. Louis de Montfort",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "St. Gianna Beretta Molla (also Apr 28) was a wife, mother, and physician who gave her life for her unborn child. What moves me most about sacrificial love in marriage? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Gianna Beretta Molla and St. Peter Chanel gave their lives in selfless love. What moves me most about sacrificial love in pastoral ministry? HDIFTYT?"
    }
  },
  {
    "id": "fixed:04-29",
    "dateKey": "04-29",
    "title": "St. Catherine of Siena",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Catherine said, \"Be who God meant you to be and you will set the world on fire.\" How have you helped me become more fully the person God created me to be? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Catherine said, \"Be who God meant you to be and you will set the world on fire.\" How have you helped me become more fully the person God created me to be? WAMFAMA?"
    }
  },
  {
    "id": "fixed:04-30",
    "dateKey": "04-30",
    "title": "St. Pius V",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "As April closes, what is one attitude or behavior of mine I feel called to re-evaluate for the sake of our relationship? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "As April closes, what is one attitude or behavior of mine I feel called to re-evaluate for the sake of my closest relationships? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-01",
    "dateKey": "05-01",
    "title": "St. Joseph the Worker",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the balance between my work/career and my vocation as your spouse? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the balance between my administrative work and my core call to be a loving shepherd and companion? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-02",
    "dateKey": "05-02",
    "title": "St. Athanasius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Athanasius stood firm even when it felt like \"the whole world\" was against him. When have I felt you truly had my back? HDIF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "St. Athanasius stood firm even when it felt like \"the whole world\" was against him. When have I felt you truly had my back? HDIF recalling that?"
    }
  },
  {
    "id": "fixed:05-03",
    "dateKey": "05-03",
    "title": "Sts. Philip & James, Apostles",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Philip asked Jesus, \"Show us the Father.\" How have I experienced God the Father's love through your love for me? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Philip asked Jesus, \"Show us the Father.\" How have I experienced God the Father's love through your love for me? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-04",
    "dateKey": "05-04",
    "title": "St. Florian",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When stress or anger flares up in our home, what helps me cool down and choose peace? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When stress or anger flares up in my rectory or community, what helps me cool down and choose peace? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-05",
    "dateKey": "05-05",
    "title": "St. Hilary of Arles",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we pray the Rosary or a simple bedtime prayer holding hands? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when I pray the Rosary or evening prayer—is it a place of tender encounter with God or a hurried duty? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-06",
    "dateKey": "05-06",
    "title": "St. Dominic Savio",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Dominic lived by \"Death rather than sin\" and radiant cheerfulness. What brings lightness and laughter into our marriage? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Dominic lived by \"Death rather than sin\" and radiant cheerfulness. What brings lightness and laughter into my priestly or consecrated vocation? HDIFAT?"
    }
  },
  {
    "id": "fixed:05-07",
    "dateKey": "05-07",
    "title": "St. Rose Venerini",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we encourage and affirm each other in front of others (family, friends, children)? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we encourage and affirm each other in front of others (family, friends, children)? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-08",
    "dateKey": "05-08",
    "title": "Our Lady of Luján / St. Peter of Tarentaise",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one unspoken expectation I have of you that I need to gently bring into the light? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one unspoken expectation I have of you that I need to gently bring into the light? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-09",
    "dateKey": "05-09",
    "title": "St. Pachomius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What does our WWME Sharing Group or Love Circle mean to me right now? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What does our WWME Sharing Group or Love Circle mean to me right now? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-10",
    "dateKey": "05-10",
    "title": "St. John of Avila & St. Damien de Veuster",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Damien chose to live among those with leprosy so they would not feel alone. When have I felt loneliest in our marriage, and when have I felt most accompanied by you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Damien chose to live among those with leprosy so they would not feel alone. When have I felt loneliest in my priestly or consecrated vocation, and when have I felt most accompanied by you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-11",
    "dateKey": "05-11",
    "title": "St. Ignatius of Laconi",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What simple, ordinary moment from yesterday made me glad to be married to you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What simple, ordinary moment from yesterday made me deeply grateful for my priestly or consecrated vocation? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-12",
    "dateKey": "05-12",
    "title": "Sts. Nereus, Achilleus & Pancras",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about inviting another couple or priest to experience a WWME Weekend? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about inviting another couple or priest to experience a WWME Weekend? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-13",
    "dateKey": "05-13",
    "title": "Our Lady of Fatima",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Our Lady called for prayer, conversion, and peace. What is one area of our home where I long for deeper peace? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Our Lady called for prayer, conversion, and peace. What is one area of my rectory or community where I long for deeper peace? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-14",
    "dateKey": "05-14",
    "title": "St. Matthias, Apostle",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Matthias was chosen to step into a new mission. What new chapter or responsibility in our life feels both exciting and daunting to me? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Matthias was chosen to step into a new mission. What new chapter or responsibility in our life feels both exciting and daunting to me? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-15",
    "dateKey": "05-15",
    "title": "St. Isidore the Farmer (San Isidro Labrador, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Feast · Patron of Farmers & Married Holiness with St. Maria de la Cabeza",
    "coupleQuestion": {
      "en": "St. Isidore and his wife St. Maria de la Cabeza were a married saintly couple who worked the land and prayed together. What does it mean to me that God calls both of us together to holiness? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "San Isidro Labrador and St. Maria de la Cabeza sanctified ordinary daily labor through prayer. Where do I find joy and holiness in the ordinary, unseen work of my ministry? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-16",
    "dateKey": "05-16",
    "title": "St. Simon Stock",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about Mary's motherly protection over our marriage and family? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about Mary's motherly protection over my priestly or consecrated vocation and family? HDIFAT?"
    }
  },
  {
    "id": "fixed:05-17",
    "dateKey": "05-17",
    "title": "St. Paschal Baylon (Obando, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Devotion · Obando Feast of St. Paschal Baylon",
    "coupleQuestion": {
      "en": "St. Paschal danced with joy before the Blessed Sacrament. When was the last time my heart felt truly celebratory about our life together? HDIF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "St. Paschal danced with joy before the Blessed Sacrament. When was the last time my heart felt truly celebratory about our life together? HDIF recalling that?"
    }
  },
  {
    "id": "fixed:05-18",
    "dateKey": "05-18",
    "title": "St. John I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one sacrifice you make for our family that I don't thank you for often enough? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one sacrifice you make for my parish or community that I don't thank you for often enough? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-19",
    "dateKey": "05-19",
    "title": "St. Celestine V",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Celestine humbly stepped down when he knew his limits. How do I feel about admitting my limits and asking you for help? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Celestine humbly stepped down when he knew his limits. How do I feel about admitting my limits and asking you for help? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-20",
    "dateKey": "05-20",
    "title": "St. Bernardine of Siena",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Bernardine preached about the power of the tongue to bless or wound. What kind of words from you build me up the most? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Bernardine preached about the power of the tongue to bless or wound. What kind of words from you build me up the most? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-21",
    "dateKey": "05-21",
    "title": "St. Christopher Magallanes & Companions",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we stand together when facing outside criticism or pressures? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we stand together when facing outside criticism or pressures? HDIFAT?"
    }
  },
  {
    "id": "fixed:05-22",
    "dateKey": "05-22",
    "title": "St. Rita of Cascia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patroness of impossible causes and a wife who endured a difficult marriage with patience and forgiveness. What \"impossible\" hope or prayer intention am I carrying in my heart right now? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Patroness of impossible causes and a wife who endured a difficult marriage with patience and forgiveness. What \"impossible\" hope or prayer intention am I carrying in my heart right now? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-23",
    "dateKey": "05-23",
    "title": "St. John Baptist de Rossi",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we care for our aging parents or elders? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we care for our aging parents or elders? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-24",
    "dateKey": "05-24",
    "title": "Mary, Help of Christians",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I feel weak in loving you unconditionally, how do I turn to God and Mary for grace? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When I feel weak in loving you unconditionally, how do I turn to God and Mary for grace? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-25",
    "dateKey": "05-25",
    "title": "St. Bede the Venerable, St. Gregory VII & St. Mary Magdalene de' Pazzi",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one story from our courtship or early marriage that I love retelling? WAMF recalling it now?"
    },
    "priestReligiousQuestion": {
      "en": "What is one memory from my seminary, novitiate, or early ministry years that I love retelling? WAMF recalling it now?"
    }
  },
  {
    "id": "fixed:05-26",
    "dateKey": "05-26",
    "title": "St. Philip Neri",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "The \"Saint of Joy\" who loved humor and humility. What quirky habit of yours secretly makes me smile? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Philip Neri was the \"Saint of Joy\" who loved humor and humility. What lighthearted moment or quirk in my community secretly makes me smile? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-27",
    "dateKey": "05-27",
    "title": "St. Augustine of Canterbury",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we step out of our comfort zone to do something new together? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we step out of our comfort zone to do something new together? HDIFAMA?"
    }
  },
  {
    "id": "fixed:05-28",
    "dateKey": "05-28",
    "title": "St. Germanus of Paris",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one area where I feel I have been merely tolerating a feeling of yours instead of truly accepting it? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one area where I feel I have been merely tolerating a feeling of yours instead of truly accepting it? HDIFTYT?"
    }
  },
  {
    "id": "fixed:05-29",
    "dateKey": "05-29",
    "title": "St. Paul VI",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Pope St. Paul VI wrote Humanae Vitae, affirming the dignity of married love. How do I feel about the sacredness of our marital embrace? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Pope St. Paul VI affirmed the sacredness of all human love and life. How do I feel about the sacred dignity of my body and celibate love in revealing God's tenderness? WAMFAMA?"
    }
  },
  {
    "id": "fixed:05-30",
    "dateKey": "05-30",
    "title": "St. Joan of Arc",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Joan listened boldly to God's voice. Where do I sense God nudging us as a couple to be bolder in love or service? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Joan listened boldly to God's voice. Where do I sense God nudging us in my vocation and community to be bolder in love or service? HDIFAT?"
    }
  },
  {
    "id": "fixed:05-31",
    "dateKey": "05-31",
    "title": "Feast of the Visitation of the Blessed Virgin Mary",
    "category": "major_solemnity",
    "liturgicalNote": "Feast of the Blessed Virgin Mary",
    "coupleQuestion": {
      "en": "Mary went \"in haste\" to serve Elizabeth, and their meeting overflowed with joy. Who in our lives needs a \"visitation\" of our couple love right now? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Mary went \"in haste\" to serve Elizabeth, and their meeting overflowed with joy. Who in my parish, community, or circle of friends needs a warm \"visitation\" of my presence right now? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-01",
    "dateKey": "06-01",
    "title": "St. Justin Martyr",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Justin sought truth all his life and found it in Christ. What truth about myself have I discovered through our dialogues? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Justin sought truth all his life and found it in Christ. What truth about myself have I discovered through our dialogues? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-02",
    "dateKey": "06-02",
    "title": "Sts. Marcellinus & Peter",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we protect our couple time from outside demands? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about protecting sacred time for prayer, rest, and deep dialogue from constant pastoral demands? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-03",
    "dateKey": "06-03",
    "title": "St. Charles Lwanga & Companions",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What gives me courage when our relationship goes through a dry or difficult spell? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What gives me courage when my closest relationships goes through a dry or difficult spell? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-04",
    "dateKey": "06-04",
    "title": "St. Francis Caracciolo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we celebrate birthdays, anniversaries, and special milestones? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we celebrate birthdays, anniversaries, and special milestones? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-05",
    "dateKey": "06-05",
    "title": "St. Boniface",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Boniface planted the Gospel in new soil. How can we keep our marriage fresh and growing rather than settling into routine? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Boniface planted the Gospel in new soil. How can we keep my priestly or consecrated vocation fresh and growing rather than settling into routine? HDIFAT?"
    }
  },
  {
    "id": "fixed:06-06",
    "dateKey": "06-06",
    "title": "St. Norbert",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Norbert was a peacemaker among feuding families. When there is tension between us, what is the first gentle step I can take toward reconciliation? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Norbert was a peacemaker among feuding families. When there is tension between us, what is the first gentle step I can take toward reconciliation? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-07",
    "dateKey": "06-07",
    "title": "Bl. Anne of St. Bartholomew",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one quiet way I felt loved by you this past week? WAMF recalling it?"
    },
    "priestReligiousQuestion": {
      "en": "What is one quiet way I felt loved by you this past week? WAMF recalling it?"
    }
  },
  {
    "id": "fixed:06-08",
    "dateKey": "06-08",
    "title": "St. William of York",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about forgiving myself when I fail to live up to the spouse I want to be? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about forgiving myself when I fail to live up to the priest or religious I want to be? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-09",
    "dateKey": "06-09",
    "title": "St. Ephrem",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Known as the \"Harp of the Spirit,\" St. Ephrem expressed faith through poetry and song. What song or melody reminds me of our love, and why? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Known as the \"Harp of the Spirit,\" St. Ephrem expressed faith through poetry and song. What song or melody reminds me of our love, and why? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-10",
    "dateKey": "06-10",
    "title": "Bl. Diana, Cecilia & Amata",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What friendships outside our marriage enrich us, and how do I feel about our social life as a couple? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What friendships outside my priestly or consecrated vocation enrich us, and how do I feel about our social life in my vocation and community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-11",
    "dateKey": "06-11",
    "title": "St. Barnabas, Apostle",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "\"Barnabas\" means Son of Encouragement. How have you encouraged me recently when I felt discouraged? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "\"Barnabas\" means Son of Encouragement. How have you encouraged me recently when I felt discouraged? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-12",
    "dateKey": "06-12",
    "title": "St. John of Sahagún (Philippine Independence Day)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Independence Day · St. John of Sahagún",
    "coupleQuestion": {
      "en": "True freedom is the freedom to love. In what way does your love make me feel free to be myself? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "True freedom is the freedom to love. In what way does your love make me feel free to be myself? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-13",
    "dateKey": "06-13",
    "title": "St. Anthony of Padua",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of lost things—what small piece of our early romance or tenderness feels \"lost\" that I would love to rediscover with you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of lost things—what small piece of my early vocational zeal or tenderness feels \"lost\" that I would love to rediscover with God? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-14",
    "dateKey": "06-14",
    "title": "St. Methodius I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the quality of our listening during our 10 & 10 dialogues lately? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the quality of our listening during our 10 & 10 dialogues lately? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-15",
    "dateKey": "06-15",
    "title": "St. Germaine Cousin",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Germaine was mistreated by her family yet responded with gentleness. When I feel hurt or defensive, what helps me stay gentle with you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Germaine was mistreated by her family yet responded with gentleness. When I feel hurt or defensive, what helps me stay gentle with you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-16",
    "dateKey": "06-16",
    "title": "St. John Francis Regis",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one fear I have about parenting, our children's future, or our legacy as a couple? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one fear I carry about the future of my parish, religious community, or spiritual legacy? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-17",
    "dateKey": "06-17",
    "title": "St. Gregory Barbarigo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we communicate about our health, stress, and energy levels? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we communicate about our health, stress, and energy levels? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-18",
    "dateKey": "06-18",
    "title": "St. Ephrem / St. Marina the Monk",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one secret hope I have for our marriage over the next five years? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one secret hope I have for my priestly or consecrated vocation over the next five years? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-19",
    "dateKey": "06-19",
    "title": "St. Romuald",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Romuald valued solitude and interior stillness. How do I feel when we sit together in comfortable silence? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Romuald valued solitude and interior stillness. How do I feel when we sit together in comfortable silence? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-20",
    "dateKey": "06-20",
    "title": "St. Silverius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When we face financial pressure or unexpected expenses, what is my strongest underlying feeling? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "When we face financial pressure or unexpected expenses, what is my strongest underlying feeling? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-21",
    "dateKey": "06-21",
    "title": "St. Aloysius Gonzaga",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Aloysius poured himself out serving plague victims. How do I feel about the way we show compassion to those suffering around us? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Aloysius poured himself out serving plague victims. How do I feel about the way we show compassion to those suffering around us? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-22",
    "dateKey": "06-22",
    "title": "St. Paulinus of Nola, St. John Fisher & St. Thomas More",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "St. Thomas More was a devoted husband and father who remained faithful to his conscience. What about your integrity do I respect most? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Thomas More remained faithful to his conscience with warmth and humor. Whose integrity in my community or WWME circle inspires me most? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-23",
    "dateKey": "06-23",
    "title": "St. Joseph Cafasso",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "How do I feel about the role of the Sacrament of Reconciliation (Confession) in renewing our marriage? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the role of the Sacrament of Reconciliation (Confession) in renewing my priestly or consecrated vocation? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-24",
    "dateKey": "06-24",
    "title": "Solemnity of the Nativity of St. John the Baptist",
    "category": "major_solemnity",
    "liturgicalNote": "Solemnity",
    "coupleQuestion": {
      "en": "John said, \"He must increase; I must decrease.\" Where in our marriage do I need to let my ego \"decrease\" so that we and Christ can increase? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "John the Baptist said, \"He must increase; I must decrease.\" Where in my ministry or community relationships do I feel invited to let my ego \"decrease\" so that Christ may shine more freely? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-25",
    "dateKey": "06-25",
    "title": "St. William of Vercelli",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one thing about our home environment that brings me peace, and one thing that stresses me? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one thing about my rectory or community environment that brings me peace, and one thing that stresses me? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-26",
    "dateKey": "06-26",
    "title": "St. Josemaría Escrivá",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Known as the \"saint of ordinary life,\" he taught that holiness is found in everyday tasks. Where do I find God in the ordinary, unglamorous moments of our marriage? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Known as the \"saint of ordinary life,\" he taught that holiness is found in everyday tasks. Where do I find God in the ordinary, unglamorous moments of my priestly or consecrated vocation? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-27",
    "dateKey": "06-27",
    "title": "Our Lady of Perpetual Help & St. Cyril of Alexandria",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "In what area of our life right now do I most feel the need to cry out to Our Lady of Perpetual Help? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "In what area of our life right now do I most feel the need to cry out to Our Lady of Perpetual Help? HDIFTYT?"
    }
  },
  {
    "id": "fixed:06-28",
    "dateKey": "06-28",
    "title": "St. Irenaeus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Irenaeus wrote, \"The glory of God is man fully alive.\" When do I feel most fully alive with you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Irenaeus wrote, \"The glory of God is man fully alive.\" When do I feel most fully alive with you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:06-29",
    "dateKey": "06-29",
    "title": "Solemnity of Sts. Peter & Paul, Apostles",
    "category": "major_solemnity",
    "liturgicalNote": "Universal Solemnity · Pillars of the Church",
    "coupleQuestion": {
      "en": "Peter and Paul had very different personalities and even disagreed sharply, yet both built up the Church. How do our differences actually strengthen our marriage? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Peter and Paul had very different temperaments and even disagreed sharply, yet both loved Christ and built up the Church. How do differences in personality within my rectory, community, or WWME team stretch and strengthen me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:06-30",
    "dateKey": "06-30",
    "title": "First Martyrs of the Holy Roman Church",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Halfway through the year—looking back on January to June, what moment of closeness with you am I most grateful for? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Halfway through the year—looking back on January to June, what moment of closeness with you am I most grateful for? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-01",
    "dateKey": "07-01",
    "title": "St. Junípero Serra",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Junípero's motto was \"Always forward, never back.\" What past mistake between us do I want to leave behind so we can move forward freely? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Junípero's motto was \"Always forward, never back.\" What past mistake between us do I want to leave behind so we can move forward freely? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-02",
    "dateKey": "07-02",
    "title": "St. Bernardine Realino",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about how we spend our weekends and rest days together? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about how we spend our weekends and rest days together? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-03",
    "dateKey": "07-03",
    "title": "St. Thomas, Apostle",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Thomas needed to touch Christ's wounds to believe. When I share my wounds or vulnerabilities with you, how do I feel about how you hold them? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Thomas needed to touch Christ's wounds to believe. When I share my wounds or vulnerabilities with you, how do I feel about how you hold them? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-04",
    "dateKey": "07-04",
    "title": "St. Elizabeth of Portugal",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "A queen who worked tirelessly for peace in her own family. What is one way I can be a stronger instrument of peace in our home? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "A queen who worked tirelessly for peace in her own family. What is one way I can be a stronger instrument of peace in my rectory or community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-05",
    "dateKey": "07-05",
    "title": "St. Anthony Zaccaria",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the spiritual habits we currently have (or wish we had) as a couple? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the spiritual habits we currently have (or wish we had) in my vocation and community? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-06",
    "dateKey": "07-06",
    "title": "St. Maria Goretti",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Maria forgave her attacker on her deathbed. Is there someone outside our marriage whom I am struggling to forgive, and how does that affect my heart? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Maria forgave her attacker on her deathbed. Is there someone outside my priestly or consecrated vocation whom I am struggling to forgive, and how does that affect my heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-07",
    "dateKey": "07-07",
    "title": "Bl. Józef & Wiktoria Ulma & Bl. Peter To Rot",
    "category": "married_saints",
    "liturgicalNote": "Married Saints & Martyrs · Witnesses to Sacramental Love & Courage",
    "coupleQuestion": {
      "en": "Bl. Józef & Wiktoria Ulma and Bl. Peter To Rot witnessed to Christian marriage and family love with heroic courage and hospitality. What makes me most grateful for the gift of our sacramental marriage today? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Bl. Józef & Wiktoria Ulma and Bl. Peter To Rot poured out their lives in courageous hospitality and witness to the Gospel. How does walking closely with WWME married couples deepen my love for my own vocation? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-08",
    "dateKey": "07-08",
    "title": "Sts. Aquila & Priscilla",
    "category": "married_saints",
    "liturgicalNote": "Married Saints · Co-Workers with St. Paul in the Gospel",
    "coupleQuestion": {
      "en": "A married couple in Scripture who worked, traveled, and evangelized side by side with St. Paul. How do I feel about us being a \"team\" for God's mission? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Sts. Aquila & Priscilla partnered side by side with St. Paul in building up the early Church. How do I feel about partnering in ecclesial unity with married couples in WWME and my parish? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-09",
    "dateKey": "07-09",
    "title": "St. Augustine Zhao Rong & Companions",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When have I felt my faith strengthened simply by watching you live yours? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "When have I felt my faith strengthened simply by watching you live yours? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-10",
    "dateKey": "07-10",
    "title": "St. Veronica Giuliani",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when you are stressed or quiet—do I tend to assume it is about me? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when you are stressed or quiet—do I tend to assume it is about me? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-11",
    "dateKey": "07-11",
    "title": "St. Benedict",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Benedict's Rule is Ora et Labora (Pray and Work). How well are we balancing prayer, work, and rest in our home? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Benedict's Rule is Ora et Labora (Pray and Work). How well are we balancing prayer, work, and rest in my rectory or community? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-12",
    "dateKey": "07-12",
    "title": "Sts. Louis & Zélie Martin",
    "category": "married_saints",
    "liturgicalNote": "Married Saints · First Married Couple Canonized Together",
    "coupleQuestion": {
      "en": "The first married couple canonized together in modern times, parents of St. Thérèse. They wrote tender love letters whenever apart. What do our written dialogue love letters mean to me? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Sts. Louis & Zélie Martin nurtured holiness through tender, honest letters whenever they were apart. What does writing heartfelt 10/10 Dialogue letters—or journaling honestly before God—mean to my interior life? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-13",
    "dateKey": "07-13",
    "title": "St. Henry",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Henry and his wife St. Cunegunde served their people together. How do I feel about how we witness our love to our neighbors and coworkers? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Henry and his wife St. Cunegunde served their people together. How do I feel about how we witness our love to our neighbors and coworkers? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-14",
    "dateKey": "07-14",
    "title": "St. Camillus de Lellis",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of the sick and caregivers. How do I feel when I think about caring for each other in sickness or old age? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of the sick and caregivers. How do I feel when I think about caring for each other in sickness or old age? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-15",
    "dateKey": "07-15",
    "title": "St. Bonaventure",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Bonaventure saw all creation as footprints of God. What detail about your face, voice, or presence reminds me of God's love? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Bonaventure saw all creation as footprints of God. What detail about your face, voice, or presence reminds me of God's love? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-16",
    "dateKey": "07-16",
    "title": "Our Lady of Mount Carmel",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Wearing the scapular is a sign of belonging to Mary. What makes me feel deeply secure in belonging to you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Wearing the scapular is a sign of belonging to Mary. What makes me feel deeply secure in belonging to you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-17",
    "dateKey": "07-17",
    "title": "St. Alexius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about simplicity in our lifestyle—are there clutter or commitments we should let go of? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about simplicity in our lifestyle—are there clutter or commitments we should let go of? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-18",
    "dateKey": "07-18",
    "title": "St. Frederick of Utrecht",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When was the last time we had a truly memorable date night or uninterrupted couple time? HDIF recalling it?"
    },
    "priestReligiousQuestion": {
      "en": "When was the last time I enjoyed truly unhurried, restorative fellowship with someone who knows my heart? HDIF recalling it?"
    }
  },
  {
    "id": "fixed:07-19",
    "dateKey": "07-19",
    "title": "St. Arsenius the Great",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Arsenius learned the value of silence. When is it hardest for me to listen without interrupting or preparing my defense? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Arsenius learned the value of silence. When is it hardest for me to listen without interrupting or preparing my defense? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-20",
    "dateKey": "07-20",
    "title": "St. Apollinaris",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one compliment or affirmation I crave hearing from you more often? WAMF sharing this with you?"
    },
    "priestReligiousQuestion": {
      "en": "What is one compliment or affirmation I crave hearing from you more often? WAMF sharing this with you?"
    }
  },
  {
    "id": "fixed:07-21",
    "dateKey": "07-21",
    "title": "St. Lawrence of Brindisi · Remembering Fr. Chuck Gallagher, S.J.",
    "category": "wwme_milestone",
    "liturgicalNote": "WWME Milestone · Remembering Fr. Chuck Gallagher, S.J. (Co-Founder of WWME)",
    "coupleQuestion": {
      "en": "Remembering Fr. Chuck Gallagher, S.J., who championed the dignity of the Sacrament of Matrimony and daily 10/10 Dialogue, how do I feel about our communication and tenderness when we are tired at the end of a long day? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Remembering Fr. Chuck Gallagher, S.J., who helped renew priesthood and marriage through WWME, how do I feel about my own honesty and openness in dialogue when I am tired at the end of a full day of ministry? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-22",
    "dateKey": "07-22",
    "title": "St. Mary Magdalene",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Jesus called Mary by her name in the garden, turning her grief into joy. When do I feel most deeply known and called by name by you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Jesus called Mary by her name in the garden, turning her grief into joy. When do I feel most deeply known and called by name by you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-23",
    "dateKey": "07-23",
    "title": "St. Bridget of Sweden",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "A wife, mother of eight, and mystic. How do I feel about the way our family life shapes our closeness—does it draw us together or stretch us thin? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Bridget balanced deep contemplation with active service. How do I feel about how my daily apostolate shapes my interior closeness with God—does it nourish me or stretch me thin? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-24",
    "dateKey": "07-24",
    "title": "St. Sharbel Makhlouf",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Sharbel lived in deep union with God. What is one prayer intention I want you to lift up for me this week? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Sharbel lived in deep union with God. What is one prayer intention I want you to lift up for me this week? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-25",
    "dateKey": "07-25",
    "title": "St. James, Apostle",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "James was one of the three apostles who witnessed the Transfiguration and Gethsemane—both glory and agony. What \"mountaintop\" moment and what \"valley\" moment have most bonded us together? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "James was one of the three apostles who witnessed the Transfiguration and Gethsemane—both glory and agony. What \"mountaintop\" moment and what \"valley\" moment have most bonded us together? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-26",
    "dateKey": "07-26",
    "title": "Sts. Joachim & Anne",
    "category": "married_saints",
    "liturgicalNote": "Married Saints · Parents of Mary & Patrons of Grandparents",
    "coupleQuestion": {
      "en": "Parents of the Blessed Virgin Mary and patrons of grandparents. What legacy of love from my own parents or grandparents do I want to carry into our home? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Sts. Joachim & Anne passed down a living faith to Mary. What legacy of faith from my parents, mentors, or elders still sustains my vocation today? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-27",
    "dateKey": "07-27",
    "title": "St. Pantaleon",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we comfort each other during grief or disappointment? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we comfort each other during grief or disappointment? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-28",
    "dateKey": "07-28",
    "title": "St. Victor I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one habit of mine that helps our daily dialogue stay alive and meaningful? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one habit of mine that helps our daily dialogue stay alive and meaningful? HDIFAMA?"
    }
  },
  {
    "id": "fixed:07-29",
    "dateKey": "07-29",
    "title": "Sts. Martha, Mary & Lazarus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Martha served busily while Mary sat at Jesus' feet. In our marriage, am I more like Martha or Mary right now, and how does that affect us? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Martha served busily while Mary sat at Jesus' feet. In my priestly or consecrated vocation, am I more like Martha or Mary right now, and how does that affect us? WAMFAMA?"
    }
  },
  {
    "id": "fixed:07-30",
    "dateKey": "07-30",
    "title": "St. Peter Chrysologus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Known as \"Golden-Worded.\" What is one phrase or sentence you have said to me in the past that I still treasure in my heart? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Known as \"Golden-Worded.\" What is one phrase or sentence you have said to me in the past that I still treasure in my heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:07-31",
    "dateKey": "07-31",
    "title": "St. Ignatius of Loyola",
    "category": "married_saints",
    "liturgicalNote": "Spirituality of the Daily Examen · Root of WWME 10/10 Dialogue",
    "coupleQuestion": {
      "en": "St. Ignatius taught the Examen—finding God in all things. Looking back over today, where did I feel God closest to us, and where did I feel distant? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Ignatius of Loyola taught the daily Examen—finding God in all things—which deeply inspired WWME's daily 10/10 Dialogue. Looking back over today, where did I feel God closest to me, and where did I feel distant? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-01",
    "dateKey": "08-01",
    "title": "St. Alphonsus Liguori",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Alphonsus taught that God's mercy is always greater than our weakness. Where in my life do I most need to trust in God's mercy today? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Alphonsus taught that God's mercy is always greater than our weakness. Where in my life do I most need to trust in God's mercy today? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-02",
    "dateKey": "08-02",
    "title": "St. Eusebius of Vercelli & St. Peter Julian Eymard",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Peter Julian Eymard loved Eucharistic Adoration. How do I feel about spending quiet time together before the Blessed Sacrament? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Peter Julian Eymard loved Eucharistic Adoration. How do I feel about spending quiet time together before the Blessed Sacrament? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-03",
    "dateKey": "08-03",
    "title": "St. Lydia Purpuraria",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Lydia opened her home to St. Paul's mission. How do I feel about our involvement in our parish or WWME community? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Lydia opened her home to St. Paul's mission. How do I feel about our involvement in our parish or WWME community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-04",
    "dateKey": "08-04",
    "title": "St. John Mary Vianney",
    "category": "holy_orders_consecrated",
    "liturgicalNote": "Patron Saint of Parish Priests · Holy Orders",
    "coupleQuestion": {
      "en": "Patron of parish priests. How do I feel about the priests who have walked with us, and how can we love and support them better? WAMFAMA?",
      "taglish": "Patron ng mga kura paroko si San Juan Vianney. Ano ang nararamdaman ko para sa mga pari na kasama nating naglalakbay, at paano natin sila mas mapaparamdam ng pagmamahal at suporta? WAMFAMA?",
      "ceb": "Patron sa mga kura paroko si San Juan Vianney. Unsa ang akong gibati alang sa mga pari nga nag-uban kanato, ug unsaon nato sila paghigugma ug pagsuporta pa og maayo? WAMFAMA?",
      "hil": "Patron sang mga kura paroko si San Juan Vianney. Ano ang akon balatyagon para sa mga pari nga nagaupod sa aton, kag paano naton sila mas mahigugma kag masuportahan? WAMFAMA?",
      "bik": "Patron kan mga kura paroko si San Juan Vianney. Ano an namamatean ko para sa mga padi na kaibahan tang naglalakaw, asin pano ta sinda mas mamomotan asin masusuportaran? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John Vianney poured out his heart as the Curé of Ars with humility and mercy. What aspect of my priestly or consecrated ministry brings me the deepest joy right now, and where do I feel most in need of renewal? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-05",
    "dateKey": "08-05",
    "title": "Dedication of the Basilica of St. Mary Major",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Our home is a \"little church.\" If someone looked at how we treat each other daily, what would they learn about God? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "my rectory or community is a \"little church.\" If someone looked at how we treat each other daily, what would they learn about God? HDIFAT?"
    }
  },
  {
    "id": "fixed:08-06",
    "dateKey": "08-06",
    "title": "Feast of the Transfiguration of the Lord",
    "category": "major_solemnity",
    "liturgicalNote": "Feast of the Lord",
    "coupleQuestion": {
      "en": "On Mount Tabor, the apostles saw Jesus' hidden glory. When have I caught a glimpse of God's radiance shining through you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "On Mount Tabor, the disciples glimpsed Jesus' hidden glory. When have I recently caught a glimpse of God's quiet radiance shining through someone in my community or parish? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-07",
    "dateKey": "08-07",
    "title": "St. Sixtus II & Companions; St. Cajetan",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Cajetan trusted completely in Divine Providence. What worry about money or security makes it hardest for me to trust God's providence? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Cajetan trusted completely in Divine Providence. What worry about money or security makes it hardest for me to trust God's providence? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-08",
    "dateKey": "08-08",
    "title": "St. Dominic",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Dominic spoke \"always to God or about God.\" How comfortable do I feel talking with you about my personal relationship with God? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Dominic spoke \"always to God or about God.\" How comfortable do I feel talking with you about my personal relationship with God? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-09",
    "dateKey": "08-09",
    "title": "St. Teresa Benedicta of the Cross (Edith Stein)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "She wrote deeply about empathy—entering into another's experience. When did I last feel you truly stepped into my shoes and felt what I was feeling? HDIF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "She wrote deeply about empathy—entering into another's experience. When did I last feel you truly stepped into my shoes and felt what I was feeling? HDIF recalling that?"
    }
  },
  {
    "id": "fixed:08-10",
    "dateKey": "08-10",
    "title": "St. Lawrence, Deacon & Martyr",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "St. Lawrence called the poor \"the true treasures of the Church.\" What do I consider the greatest treasure of our marriage? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Lawrence called the poor \"the true treasures of the Church.\" What do I consider the greatest treasure of my priestly or consecrated vocation? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-11",
    "dateKey": "08-11",
    "title": "St. Clare of Assisi",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Clare embraced joyful poverty and deep contemplation. What unnecessary worry or possession could I let go of to love you more freely? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Clare embraced joyful poverty and deep contemplation. What unnecessary worry or possession could I let go of to love you more freely? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-12",
    "dateKey": "08-12",
    "title": "St. Jane Frances de Chantal",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "A loving wife and mother who later founded the Visitation Order with St. Francis de Sales. How do I feel when we navigate major life transitions together? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "A loving wife and mother who later founded the Visitation Order with St. Francis de Sales. How do I feel when we navigate major life transitions together? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-13",
    "dateKey": "08-13",
    "title": "Sts. Pontian & Hippolytus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "They were once rivals who reconciled in exile and died as friends. Is there any lingering resentment between us that needs a gentle healing dialogue? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "They were once rivals who reconciled in exile and died as friends. Is there any lingering resentment between us that needs a gentle healing dialogue? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-14",
    "dateKey": "08-14",
    "title": "St. Maximilian Kolbe",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "Fr. Kolbe offered his life for a married father in Auschwitz. What does \"laying down my life for you\" look like in the ordinary moments of this week? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Fr. Kolbe offered his life for a married father in Auschwitz. What does \"laying down my life for you\" look like in the ordinary moments of this week? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-15",
    "dateKey": "08-15",
    "title": "Solemnity of the Assumption of the Blessed Virgin Mary",
    "category": "major_solemnity",
    "liturgicalNote": "Universal Solemnity",
    "coupleQuestion": {
      "en": "Mary was assumed body and soul into heavenly glory—a promise of our eternal destiny. How do I feel when I imagine our love continuing into eternity with God? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Mary was assumed body and soul into heavenly glory—a sign of hope for the whole Church. How do I feel when I reflect on the eternal fruitfulness of the love and ministry God has entrusted to me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-16",
    "dateKey": "08-16",
    "title": "St. Stephen of Hungary & St. Roch (San Roque, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Devotion · San Roque & St. Stephen of Hungary",
    "coupleQuestion": {
      "en": "St. Roch tended plague victims with tenderness. How do I feel about the way we care for each other when one of us is emotionally drained? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Roch tended plague victims with tenderness. How do I feel about the way we care for each other when one of us is emotionally drained? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-17",
    "dateKey": "08-17",
    "title": "St. Hyacinth of Poland",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one thing about our marriage today that I am deeply proud of? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one thing about my priestly or consecrated vocation today that I am deeply proud of? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-18",
    "dateKey": "08-18",
    "title": "St. Helena",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Helena searched persistently until she found the True Cross. What good quality in you do I sometimes overlook when I am busy or distracted? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Helena searched persistently until she found the True Cross. What good quality in you do I sometimes overlook when I am busy or distracted? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-19",
    "dateKey": "08-19",
    "title": "St. John Eudes",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Apostle of the Hearts of Jesus and Mary. How do I feel about the tenderness and warmth of our emotional connection right now? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Apostle of the Hearts of Jesus and Mary. How do I feel about the tenderness and warmth of our emotional connection right now? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-20",
    "dateKey": "08-20",
    "title": "St. Bernard of Clairvaux",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Bernard wrote, \"The measure of love is to love without measure.\" Where have I been measuring or \"keeping score\" in our marriage? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Bernard wrote, \"The measure of love is to love without measure.\" Where have I been measuring or \"keeping score\" in my priestly or consecrated vocation? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-21",
    "dateKey": "08-21",
    "title": "St. Pius X",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Pope St. Pius X encouraged frequent Holy Communion. What nourishes my soul most when I feel spiritually dry? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Pope St. Pius X encouraged frequent Holy Communion. What nourishes my soul most when I feel spiritually dry? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-22",
    "dateKey": "08-22",
    "title": "Queenship of the Blessed Virgin Mary",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "In what ways do you make me feel cherished, honored, and special? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "In what ways do you make me feel cherished, honored, and special? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-23",
    "dateKey": "08-23",
    "title": "St. Rose of Lima (Patroness of the Philippines & the Americas)",
    "category": "philippine_feast",
    "liturgicalNote": "Patroness of the Philippines & the Americas · St. Rose of Lima",
    "coupleQuestion": {
      "en": "St. Rose found deep joy in hidden sacrifices. What hidden sacrifice have I noticed you making lately? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Rose found deep joy in hidden sacrifices. What hidden sacrifice have I noticed you making lately? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-24",
    "dateKey": "08-24",
    "title": "St. Bartholomew, Apostle",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Jesus called Nathanael \"a true Israelite in whom there is no guile.\" How safe do I feel being completely transparent—with no masks—around you? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Jesus called Nathanael \"a true Israelite in whom there is no guile.\" How safe do I feel being completely transparent—with no masks—around you? WAMFAMA?"
    }
  },
  {
    "id": "fixed:08-25",
    "dateKey": "08-25",
    "title": "St. Louis IX & St. Joseph Calasanz",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "King St. Louis was a devoted husband to Margaret of Provence and father of eleven. What do I appreciate most about you as a partner in building our family? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Louis IX and St. Joseph Calasanz served families and the young with tender strength. What do I appreciate most about the lay partners who build up the Church beside me? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-26",
    "dateKey": "08-26",
    "title": "Our Lady of Czestochowa",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "The Black Madonna bears scars on her face yet remains radiant. What \"scar\" or past struggle in our marriage has actually made our love stronger? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "The Black Madonna bears scars on her face yet remains radiant. What \"scar\" or past struggle in my priestly or consecrated vocation has actually made our love stronger? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-27",
    "dateKey": "08-27",
    "title": "St. Monica",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "St. Monica prayed with tears for decades for her husband and son. Who in our family am I praying for persistently, and what do I feel as I wait on God's timing? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Monica prayed with tears for decades for her husband and son. Who in my parish or community am I praying for persistently, and what do I feel as I wait on God's timing? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-28",
    "dateKey": "08-28",
    "title": "St. Augustine of Hippo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "\"Our hearts are restless until they rest in You.\" Where is my heart feeling restless right now? WAMF sharing this with you?"
    },
    "priestReligiousQuestion": {
      "en": "\"Our hearts are restless until they rest in You.\" Where is my heart feeling restless right now? WAMF sharing this with you?"
    }
  },
  {
    "id": "fixed:08-29",
    "dateKey": "08-29",
    "title": "Passion of St. John the Baptist",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "John spoke truth even when it cost him. When I need to confront an issue in our marriage, how can I do it with both honesty and tender love? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "John spoke truth even when it cost him. When I need to confront an issue in my priestly or consecrated vocation, how can I do it with both honesty and tender love? HDIFAMA?"
    }
  },
  {
    "id": "fixed:08-30",
    "dateKey": "08-30",
    "title": "St. Jeanne Jugan",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Jeanne begged with humility for the elderly poor. How do I feel about asking you for what I emotionally need instead of expecting you to guess? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Jeanne begged with humility for the elderly poor. How do I feel about asking you for what I emotionally need instead of expecting you to guess? HDIFTYT?"
    }
  },
  {
    "id": "fixed:08-31",
    "dateKey": "08-31",
    "title": "St. Raymond Nonnatus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of expectant mothers and families. What hope or prayer do I hold in my heart for the next generation of our family? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of expectant mothers and families. What hope or prayer do I hold in my heart for the next generation of my parish or community? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-01",
    "dateKey": "09-01",
    "title": "World Day of Prayer for the Care of Creation / St. Giles",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we slow down to appreciate the beauty of God's creation together? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we slow down to appreciate the beauty of God's creation together? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-02",
    "dateKey": "09-02",
    "title": "Bl. John Francis Burté & Companions",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When life feels noisy and rushed, what helps me return to our \"sacred space\" of daily dialogue? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "When life feels noisy and rushed, what helps me return to our \"sacred space\" of daily dialogue? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-03",
    "dateKey": "09-03",
    "title": "St. Gregory the Great",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Gregory called himself \"Servant of the servants of God.\" How do I feel when I serve you without expecting anything in return? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Gregory called himself \"Servant of the servants of God.\" How do I feel when I serve you without expecting anything in return? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-04",
    "dateKey": "09-04",
    "title": "St. Rose of Viterbo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one youthful dream or passion of mine that I haven't shared with you in a long time? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one youthful dream or passion of mine that I haven't shared with you in a long time? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-05",
    "dateKey": "09-05",
    "title": "St. Teresa of Calcutta",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Mother Teresa said, \"Love begins at home.\" What small gesture of love can I do today right inside our home? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Mother Teresa said, \"Love begins at home.\" What small gesture of love can I do today right inside my rectory or community? HDIFAT?"
    }
  },
  {
    "id": "fixed:09-06",
    "dateKey": "09-06",
    "title": "St. Eleutherius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we welcome guests, friends, or fellow WWME couples into our lives? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we welcome guests, friends, or fellow WWME couples into our lives? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-07",
    "dateKey": "09-07",
    "title": "St. Regina",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I feel criticized or misunderstood, what is the tender need behind my reaction? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "When I feel criticized or misunderstood, what is the tender need behind my reaction? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-08",
    "dateKey": "09-08",
    "title": "Feast of the Nativity of the Blessed Virgin Mary",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "On Mary's birthday, we celebrate new life and grace. What feels \"newly born\" or refreshed in our marriage this year? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "On Mary's birthday, we celebrate new life and grace. What feels \"newly born\" or refreshed in my priestly or consecrated vocation this year? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-09",
    "dateKey": "09-09",
    "title": "St. Peter Claver",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Peter Claver ministered to the forgotten with tangible love. Who around us feels lonely or overlooked, and how could we reach out as a couple? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Peter Claver ministered to the forgotten with tangible love. Who in my parish or community feels lonely or overlooked, and how is God nudging me to draw near? HDIFAT?"
    }
  },
  {
    "id": "fixed:09-10",
    "dateKey": "09-10",
    "title": "St. Nicholas of Tolentino · 2016 WWME Rome Pilgrimage Anniversary",
    "category": "wwme_milestone",
    "liturgicalNote": "WWME Milestone · Remembering the 2016 Rome Pilgrimage & Jubilee of Mercy",
    "coupleQuestion": {
      "en": "How do I feel about the way we pray for our deceased loved ones and remember their legacy? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Remembering our 2016 WWME Rome Pilgrimage and the communion of saints, how do I feel about the way I pray for deceased brother priests, mentors, and loved ones who shaped my vocation? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-11",
    "dateKey": "09-11",
    "title": "Sts. Protus & Hyacinth",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "In moments of sudden fear or tragedy in the world, what comforts me most about having you by my side? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "In moments of sudden fear or tragedy in the world, what comforts me most about having you by my side? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-12",
    "dateKey": "09-12",
    "title": "Most Holy Name of Mary",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What tender nickname, tone of voice, or way you call my name melts my heart? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What warm, genuine way a friend, brother priest, sister, or parishioner affirms me truly lifts my spirit? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-13",
    "dateKey": "09-13",
    "title": "St. John Chrysostom",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John called the Christian home a \"little church\" (ecclesia domestica). How does our home feel like a sanctuary of God's love to me? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John called the Christian home a \"little church\" (ecclesia domestica). How does my rectory or community feel like a sanctuary of God's love to me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-14",
    "dateKey": "09-14",
    "title": "Feast of the Exaltation of the Holy Cross",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Through the Cross, suffering is transformed into redemptive love. What past hardship we endured together now feels like a source of grace? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Through the Cross, suffering is transformed into redemptive love. What past hardship we endured together now feels like a source of grace? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-15",
    "dateKey": "09-15",
    "title": "Our Lady of Sorrows",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Mary stood faithfully at the foot of the Cross. When I am grieving or deeply sad, what kind of presence from you helps me most? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Mary stood faithfully at the foot of the Cross. When I am grieving or deeply sad, what kind of presence from you helps me most? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-16",
    "dateKey": "09-16",
    "title": "Sts. Cornelius & Cyprian",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "These two bishops disagreed strongly yet remained united in charity. How do I feel about how we handle differences of opinion? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "These two bishops disagreed strongly yet remained united in charity. How do I feel about how we handle differences of opinion? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-17",
    "dateKey": "09-17",
    "title": "St. Robert Bellarmine & St. Hildegard of Bingen",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Hildegard celebrated creativity and wholeness. What creative or fun activity would I love to try together with you? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Hildegard celebrated creativity and wholeness. What creative or fun activity would I love to try together with you? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-18",
    "dateKey": "09-18",
    "title": "St. Joseph of Cupertino",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Known for his childlike wonder and simplicity. When did I last feel a sense of childlike wonder or awe with you? HDIF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "Known for his childlike wonder and simplicity. When did I last feel a sense of childlike wonder or awe with you? HDIF recalling that?"
    }
  },
  {
    "id": "fixed:09-19",
    "dateKey": "09-19",
    "title": "St. Januarius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one \"miracle of Cana\" (water turned into wine) that God has worked in our marriage since our Weekend? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one \"miracle of Cana\" (water turned into wine) that God has worked in my vocation since my original WWME Weekend? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-20",
    "dateKey": "09-20",
    "title": "Sts. Andrew Kim Tae-gŏn, Paul Chŏng Ha-sang & Companions (Korean Martyrs)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "These laypeople and priests risked everything to keep the faith alive. How do I feel about my commitment to keeping our faith vibrant in our home? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "These laypeople and priests risked everything to keep the faith alive. How do I feel about my commitment to keeping our faith vibrant in my rectory or community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-21",
    "dateKey": "09-21",
    "title": "St. Matthew, Apostle & Evangelist",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Jesus called Matthew right from his tax collector's post and invited himself to dinner. Where do I feel Jesus inviting Himself into our ordinary daily life right now? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Jesus called Matthew right from his tax collector's post and invited himself to dinner. Where do I feel Jesus inviting Himself into our ordinary daily life right now? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-22",
    "dateKey": "09-22",
    "title": "St. Thomas of Villanova",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about our generosity toward the poor and those in need? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about our generosity toward the poor and those in need? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-23",
    "dateKey": "09-23",
    "title": "St. Pius of Pietrelcina (Padre Pio)",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "Padre Pio famously said, \"Pray, hope, and don't worry.\" What worry am I holding onto today that I want to hand over to God with you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Padre Pio famously said, \"Pray, hope, and don't worry.\" What worry am I holding onto today that I want to hand over to God with you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-24",
    "dateKey": "09-24",
    "title": "Our Lady of Walsingham / Our Lady of Mercy",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When was the last time I felt deeply relieved after sharing a heavy feeling in dialogue? WAMF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "When was the last time I felt deeply relieved after sharing a heavy feeling in dialogue? WAMF recalling that?"
    }
  },
  {
    "id": "fixed:09-25",
    "dateKey": "09-25",
    "title": "St. Finbarr",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one thing about my daily routine that I want to adjust so I can be more present to you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one thing about my daily routine that I want to adjust so I can be more present to you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:09-26",
    "dateKey": "09-26",
    "title": "Sts. Cosmas & Damian",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Twin brothers and physicians who healed without charging a fee. In what ways does your love bring healing to my tired heart? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Twin brothers and physicians who healed without charging a fee. In what ways does your love bring healing to my tired heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-27",
    "dateKey": "09-27",
    "title": "St. Vincent de Paul",
    "category": "holy_orders_consecrated",
    "coupleQuestion": {
      "en": "St. Vincent served Christ in the poor with practical love. What is one practical, concrete way I can lighten your load this week? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Vincent served Christ in the poor with practical love. What is one practical, concrete way I can lighten your load this week? HDIFAT?"
    }
  },
  {
    "id": "fixed:09-28",
    "dateKey": "09-28",
    "title": "St. Lorenzo Ruiz & Companions (First Filipino Saint)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Memorial · First Filipino Saint & Martyr",
    "coupleQuestion": {
      "en": "The first Filipino saint, a married father of three, who declared, \"Had I a thousand lives, all these to Him shall I offer.\" How do I feel about the depth of my commitment to God and to you? WAMFAMA?",
      "taglish": "Ipinahayag ni San Lorenzo Ruiz, ang unang Pilipinong santo at ama ng tatlong anak, \"Kung mayroon man akong sanlibong buhay, lahat ay iaalay ko sa Kanya.\" Ano ang nararamdaman ko sa lalim ng aking pangako sa Diyos at sa iyo? WAMFAMA?",
      "ceb": "Si San Lorenzo Ruiz, unang Pilipinong santo ug amahan sa tulo ka anak, miingon, \"Kon duna pa koy usa ka libo ka kinabuhi, ang tanan akong ihalad Kaniya.\" Unsa ang akong gibati sa giladmon sa akong panaad sa Diyos ug kanimo? WAMFAMA?",
      "hil": "Si San Lorenzo Ruiz, una nga Pilipino nga santo kag amay sang tatlo ka kabataan, nagsiling, \"Kon may isa ako ka libo ka kabuhi, tanan ihalad ko sa Iya.\" Ano ang akon balatyagon sa kadalom sang akon panaad sa Diyos kag sa imo? WAMFAMA?",
      "bik": "Si San Lorenzo Ruiz, enot na Pilipinong santo asin ama nin tulong aki, nagsabi, \"Kun igwa akong sanribong buhay, gabos idodolot ko sa Saiya.\" Ano an namamatean ko sa rarom kan sakong panuga sa Diyos asin saimo? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "San Lorenzo Ruiz declared, \"Had I a thousand lives, all these to Him shall I offer.\" How do I feel today about the depth of my \"yes\" to God and to the people entrusted to my care? WAMFAMA?"
    }
  },
  {
    "id": "fixed:09-29",
    "dateKey": "09-29",
    "title": "Feast of Sts. Michael, Gabriel & Raphael, Archangels",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Michael protects, Gabriel brings good news, Raphael heals. Which of these three graces—protection, good news, or healing—does our marriage need most right now? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Michael protects, Gabriel brings good news, Raphael heals. Which of these three graces—protection, good news, or healing—does my priestly or consecrated vocation need most right now? HDIFTYT?"
    }
  },
  {
    "id": "fixed:09-30",
    "dateKey": "09-30",
    "title": "St. Jerome",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "\"Ignorance of Scripture is ignorance of Christ.\" What Bible verse or Gospel story speaks most deeply to our marriage right now? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "\"Ignorance of Scripture is ignorance of Christ.\" What Bible verse or Gospel story speaks most deeply to my priestly or consecrated vocation right now? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-01",
    "dateKey": "10-01",
    "title": "St. Thérèse of the Child Jesus (Lisieux)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Thérèse lived the \"Little Way\"—doing small things with great love. What small, everyday gesture from you makes me feel deeply loved? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Thérèse lived the \"Little Way\"—doing small things with great love. What small, everyday gesture from you makes me feel deeply loved? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-02",
    "dateKey": "10-02",
    "title": "Holy Guardian Angels",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel knowing that God watches over us and sends us help even when we feel overwhelmed? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel knowing that God watches over us and sends us help even when we feel overwhelmed? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-03",
    "dateKey": "10-03",
    "title": "St. Theodora Guérin",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one fear about the future that shrinks when I remember we face it together? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one fear about the future that shrinks when I remember we face it together? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-04",
    "dateKey": "10-04",
    "title": "St. Francis of Assisi",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Francis prayed, \"Make me an instrument of Your peace.\" Where in our relationship am I called to bring pardon, faith, hope, or light today? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Francis prayed, \"Make me an instrument of Your peace.\" Where in my closest relationships am I called to bring pardon, faith, hope, or light today? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-05",
    "dateKey": "10-05",
    "title": "St. Faustina Kowalska",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Apostle of Divine Mercy. How do I feel about the phrase, \"Jesus, I trust in You,\" when applied to our current challenges? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Apostle of Divine Mercy. How do I feel about the phrase, \"Jesus, I trust in You,\" when applied to our current challenges? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-06",
    "dateKey": "10-06",
    "title": "St. Bruno & Bl. Marie Rose Durocher",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the quiet, unhurried moments we share—do we have enough of them? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the quiet, unhurried moments we share—do we have enough of them? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-07",
    "dateKey": "10-07",
    "title": "Memorial of Our Lady of the Rosary",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Devotion · Our Lady of the Rosary (La Naval de Manila)",
    "coupleQuestion": {
      "en": "As we meditate on the Joyful, Luminous, Sorrowful, and Glorious mysteries, which \"mystery\" best describes the season our marriage is in right now? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "As we pray the Joyful, Luminous, Sorrowful, and Glorious mysteries of the Rosary, which \"mystery\" best reflects the season of my priestly or consecrated journey right now? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-08",
    "dateKey": "10-08",
    "title": "St. Pelagia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one habit or attitude I have outgrown since we got married that makes me grateful for how we've grown? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one habit or attitude I have outgrown since my ordination or profession that makes me grateful for how we've grown? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-09",
    "dateKey": "10-09",
    "title": "St. Denis & Companions; St. John Leonardi",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John Henry Newman (Oct 9) chose the motto Cor ad cor loquitur (\"Heart speaks unto heart\"). When did I last feel my heart truly speaking to your heart? HDIF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "St. John Henry Newman (Oct 9) chose the motto Cor ad cor loquitur (\"Heart speaks unto heart\"). When did I last feel my heart truly speaking to your heart? HDIF recalling that?"
    }
  },
  {
    "id": "fixed:10-10",
    "dateKey": "10-10",
    "title": "St. Francis Borgia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about letting go of control and letting you handle things in your own unique way? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about letting go of control and letting you handle things in your own unique way? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-11",
    "dateKey": "10-11",
    "title": "St. John XXIII",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Good Pope John opened the windows of the Church to let in fresh air. What \"window\" in our marriage needs to be opened to let in fresh air? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Good Pope John opened the windows of the Church to let in fresh air. What \"window\" in my priestly or consecrated vocation needs to be opened to let in fresh air? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-12",
    "dateKey": "10-12",
    "title": "Our Lady of the Pillar (Nuestra Señora del Pilar, Zamboanga, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Devotion · Nuestra Señora del Pilar",
    "coupleQuestion": {
      "en": "What makes our marriage feel strong and steady like a pillar during life's storms? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What makes my priestly or consecrated vocation feel strong and steady like a pillar during life's storms? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-13",
    "dateKey": "10-13",
    "title": "Bl. Alexandrina Maria da Costa",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we share our struggles honestly with another trusted WWME couple? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we share our struggles honestly with another trusted WWME companion? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-14",
    "dateKey": "10-14",
    "title": "St. Callistus I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Callistus knew failure and redemption before becoming pope. How do I feel about how you respond to me when I make a mistake? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Callistus knew failure and redemption before becoming pope. How do I feel about how you respond to me when I make a mistake? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-15",
    "dateKey": "10-15",
    "title": "St. Teresa of Ávila",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Teresa reminded us, \"Christ has no body now on earth but yours.\" How have you been Christ's hands, eyes, or embrace for me lately? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Teresa of Ávila reminded us, \"Christ has no body now on earth but yours.\" How have I experienced others being Christ's hands, eyes, or embrace for me lately? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-16",
    "dateKey": "10-16",
    "title": "St. Hedwig & St. Margaret Mary Alacoque",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Hedwig was a wife and mother known for mercy. How do I feel about the tenderness of the Sacred Heart toward our marriage? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Hedwig was a wife and mother known for mercy. How do I feel about the tenderness of the Sacred Heart toward my priestly or consecrated vocation? HDIFAT?"
    }
  },
  {
    "id": "fixed:10-17",
    "dateKey": "10-17",
    "title": "St. Ignatius of Antioch",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Ignatius wrote of becoming \"wheat of God, ground by the teeth\" to become pure bread. What does it mean to me for us to be \"bread broken and blood outpoured\" for others? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Ignatius wrote of becoming \"wheat of God, ground by the teeth\" to become pure bread. What does it mean to me for us to be \"bread broken and blood outpoured\" for others? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-18",
    "dateKey": "10-18",
    "title": "St. Luke the Evangelist",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Luke is the Gospel writer of mercy, the Prodigal Son, and the Road to Emmaus. Describe a time when our hearts felt \"burning within us\" like the disciples at Emmaus. HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Luke is the Gospel writer of mercy, the Prodigal Son, and the Road to Emmaus. Describe a time when our hearts felt \"burning within us\" like the disciples at Emmaus. HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-19",
    "dateKey": "10-19",
    "title": "Sts. John de Brébeuf, Isaac Jogues & Companions; St. Paul of the Cross",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What sacrifice in our marriage has felt hardest for me recently, and what grace came from it? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What sacrifice in my priestly or consecrated vocation has felt hardest for me recently, and what grace came from it? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-20",
    "dateKey": "10-20",
    "title": "St. Paul of the Cross / St. Bertilla Boscardin",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we encourage each other's personal dreams and gifts? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we encourage each other's personal dreams and gifts? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-21",
    "dateKey": "10-21",
    "title": "Canonization Anniversary of San Pedro Calungsod (2012) & St. Hilarion",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Milestone · Canonization of San Pedro Calungsod (Oct 21, 2012)",
    "coupleQuestion": {
      "en": "How do I feel about witnessing to our young people and friends that lifelong, joyful marriage is possible? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "Remembering San Pedro Calungsod's youthful courage and missionary witness, how do I feel about accompanying young people and families in discovering the joy of a faithful Catholic vocation? HDIFAT?"
    }
  },
  {
    "id": "fixed:10-22",
    "dateKey": "10-22",
    "title": "St. John Paul II",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "The \"Pope of the Family\" who wrote Familiaris Consortio and Theology of the Body. How do I feel about the truth that our bodies and our marriage reveal God's love to the world? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John Paul II taught Theology of the Body—that every human person is made for sincere self-gift. How do I feel about how my celibate life reveals God's spousal love for the Church? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-23",
    "dateKey": "10-23",
    "title": "St. John of Capistrano",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one area of my life where I feel spiritually energized right now—and one where I feel tired? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one area of my life where I feel spiritually energized right now—and one where I feel tired? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-24",
    "dateKey": "10-24",
    "title": "St. Anthony Mary Claret",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Anthony burned with missionary zeal. Who is one couple we know who might really benefit from a WWME Weekend, and how do I feel about inviting them? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Anthony burned with missionary zeal. Who is one couple we know who might really benefit from a WWME Weekend, and how do I feel about inviting them? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-25",
    "dateKey": "10-25",
    "title": "Sts. Chrysanthus & Daria",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "A married couple who lived their faith courageously together. What makes me feel proud to be your spouse? WAMF writing this to you?"
    },
    "priestReligiousQuestion": {
      "en": "Sts. Chrysanthus & Daria lived their faith courageously. What makes me feel deeply grateful and proud to belong to Christ and His Church today? WAMF writing this?"
    }
  },
  {
    "id": "fixed:10-26",
    "dateKey": "10-26",
    "title": "St. Cedd",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel when we sit down to plan our upcoming holidays and family gatherings? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel when we sit down to plan our upcoming holidays and family gatherings? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-27",
    "dateKey": "10-27",
    "title": "St. Frumentius",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "On this anniversary of St. John Paul II's 1986 Assisi gathering for peace and dialogue, what does true dialogue mean to me now compared to before our Weekend? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "On this anniversary of St. John Paul II's 1986 Assisi gathering for peace and dialogue, what does true dialogue mean to me now compared to before our Weekend? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-28",
    "dateKey": "10-28",
    "title": "Sts. Simon & Jude, Apostles",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "St. Jude is patron of hopeless cases. Is there an area of our relationship where I have quietly given up hoping for change? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Jude is patron of hopeless cases. Is there an area of my closest relationships where I have quietly given up hoping for change? HDIFTYT?"
    }
  },
  {
    "id": "fixed:10-29",
    "dateKey": "10-29",
    "title": "St. Narcissus of Jerusalem",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one small way I can show you extra thoughtfulness tomorrow? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What is one small way I can show you extra thoughtfulness tomorrow? HDIFAMA?"
    }
  },
  {
    "id": "fixed:10-30",
    "dateKey": "10-30",
    "title": "St. Alphonsus Rodriguez",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "A humble doorkeeper who greeted every visitor as Christ. How do I feel about the way we greet each other when we come home each day? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Alphonsus Rodriguez greeted every visitor as Christ. How do I feel about the warmth and hospitality people encounter when they knock on my door? WAMFAMA?"
    }
  },
  {
    "id": "fixed:10-31",
    "dateKey": "10-31",
    "title": "St. Wolfgang",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "On the Eve of All Saints, what saintly quality do I already see growing in you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "On the Eve of All Saints, what saintly quality do I already see growing in you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-01",
    "dateKey": "11-01",
    "title": "Solemnity of All Saints",
    "category": "major_solemnity",
    "liturgicalNote": "Universal Solemnity · Universal Call to Holiness",
    "coupleQuestion": {
      "en": "We are all called to holiness—not perfection, but faithful love. How do I feel about our mission to help each other get to heaven? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "We are all called to holiness—not cold perfection, but faithful, tender love. How do I feel about our shared mission as priests, religious, and couples to help one another reach heaven? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-02",
    "dateKey": "11-02",
    "title": "Commemoration of All the Faithful Departed (All Souls' Day)",
    "category": "major_solemnity",
    "liturgicalNote": "All Souls' Day · Philippine Undas Remembrance",
    "coupleQuestion": {
      "en": "Remembering our beloved family members who have passed on, what memory of them touches my heart today, and how would I like to be remembered by you one day? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Remembering beloved family members, mentors, and parishioners who have gone before us, whose memory touches my heart today, and how do I hope my love and ministry will be remembered? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-03",
    "dateKey": "11-03",
    "title": "St. Martin de Porres",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Martin served everyone with humble, joyful charity regardless of status. How do I feel about the humility we practice in our home? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Martin served everyone with humble, joyful charity regardless of status. How do I feel about the humility we practice in my rectory or community? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-04",
    "dateKey": "11-04",
    "title": "St. Charles Borromeo",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Charles worked tirelessly for Church renewal. What does \"renewing the Church by renewing the family\" feel like in my heart? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Charles worked tirelessly for Church renewal. What does \"renewing the Church by renewing the family\" feel like in my heart? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-05",
    "dateKey": "11-05",
    "title": "Sts. Elizabeth & Zechariah",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "An older married couple who waited long years for God's promise. How do I feel when God's answer to our prayers is \"Wait\"? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "An older married couple who waited long years for God's promise. How do I feel when God's answer to our prayers is \"Wait\"? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-06",
    "dateKey": "11-06",
    "title": "St. Leonard of Noblac",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What emotional \"chain\" (fear, pride, resentment) do I most want God to free me from so I can love you better? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What emotional \"chain\" (fear, pride, resentment) do I most want God to free me from so I can love you better? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-07",
    "dateKey": "11-07",
    "title": "St. Willibrord",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we share our faith stories with others? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we share our faith stories with others? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-08",
    "dateKey": "11-08",
    "title": "Bl. John Duns Scotus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "He celebrated God's unconditional love in creation. When do I feel most unconditionally loved by you? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "He celebrated God's unconditional love in creation. When do I feel most unconditionally loved by you? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-09",
    "dateKey": "11-09",
    "title": "Dedication of the Lateran Basilica",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "The \"mother and head of all churches.\" How do I feel about our sense of belonging to the wider Catholic Church? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "The \"mother and head of all churches.\" How do I feel about our sense of belonging to the wider Catholic Church? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-10",
    "dateKey": "11-10",
    "title": "St. Leo the Great",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Leo said, \"Christian, remember your dignity.\" What helps me remember my own dignity and worth when I feel discouraged? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Leo said, \"Christian, remember your dignity.\" What helps me remember my own dignity and worth when I feel discouraged? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-11",
    "dateKey": "11-11",
    "title": "St. Martin of Tours",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Martin cut his cloak in half to share with a shivering beggar, and saw Christ in him. When have I felt you share your warmth with me when I was \"cold\" or hurting? WAMF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "St. Martin cut his cloak in half to share with a shivering beggar, and saw Christ in him. When have I felt you share your warmth with me when I was \"cold\" or hurting? WAMF recalling that?"
    }
  },
  {
    "id": "fixed:11-12",
    "dateKey": "11-12",
    "title": "St. Josaphat",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Josaphat gave his life for Church unity. What is one habit that strengthens our unity as husband and wife? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Josaphat gave his life for Church unity. What is one habit that strengthens our unity in my community and ministry? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-13",
    "dateKey": "11-13",
    "title": "St. Frances Xavier Cabrini",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Mother Cabrini said, \"I can do all things in Him who strengthens me.\" What challenge ahead of us do I want to place in Christ's strength together? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Mother Cabrini said, \"I can do all things in Him who strengthens me.\" What challenge ahead of us do I want to place in Christ's strength together? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-14",
    "dateKey": "11-14",
    "title": "St. Lawrence O'Toole",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about how we balance time with our children/family versus time just for the two of us? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about how I balance serving my wider parish/apostolate versus nurturing my closest personal and community relationships? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-15",
    "dateKey": "11-15",
    "title": "St. Albert the Great",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one new thing I have learned about you this year that surprised or delighted me? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one new thing I have learned about you this year that surprised or delighted me? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-16",
    "dateKey": "11-16",
    "title": "St. Margaret of Scotland & St. Gertrude",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "St. Margaret was a devoted wife and mother of eight who softened her husband's heart through love. How has your love softened a hard place in my heart? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Margaret softened hearts through patient love. How has someone's patient love softened a guarded or tired place in my own heart? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-17",
    "dateKey": "11-17",
    "title": "St. Elizabeth of Hungary",
    "category": "married_saints",
    "coupleQuestion": {
      "en": "Deeply in love with her husband Ludwig, St. Elizabeth served the poor with radiant generosity. What is one way our love overflows to bless people outside our family? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Elizabeth of Hungary served the poor with radiant generosity. What is one way my joy in Christ overflows to bless people outside my usual circle? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-18",
    "dateKey": "11-18",
    "title": "Dedication of the Basilicas of Sts. Peter & Paul",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the foundation of trust we have built in our marriage? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the foundation of trust we have built in my priestly or consecrated vocation? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-19",
    "dateKey": "11-19",
    "title": "St. Mechtilde",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one prayer of thanksgiving I want to offer God for you today? WAMF writing this?"
    },
    "priestReligiousQuestion": {
      "en": "What is one prayer of thanksgiving I want to offer God for you today? WAMF writing this?"
    }
  },
  {
    "id": "fixed:11-20",
    "dateKey": "11-20",
    "title": "St. Edmund the Martyr",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When I feel tempted to give up or pull back emotionally, what draws me back to choosing love? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "When I feel tempted to give up or pull back emotionally, what draws me back to choosing love? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-21",
    "dateKey": "11-21",
    "title": "Presentation of the Blessed Virgin Mary",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Mary dedicated her whole life to God from childhood. What part of my life do I still hold back from God—or from you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Mary dedicated her whole life to God from childhood. What part of my life do I still hold back from God—or from you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-22",
    "dateKey": "11-22",
    "title": "St. Cecilia",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patroness of music—she \"sang to the Lord in her heart.\" What makes my heart sing with gratitude when I look at you? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patroness of music—she \"sang to the Lord in her heart.\" What makes my heart sing with gratitude when I look at you? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-23",
    "dateKey": "11-23",
    "title": "St. Clement I, St. Columban & Bl. Miguel Pro",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Bl. Miguel Pro lived with joyful courage even in trial. What gives me hope when times feel tough? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Bl. Miguel Pro lived with joyful courage even in trial. What gives me hope when times feel tough? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-24",
    "dateKey": "11-24",
    "title": "St. Andrew Dũng-Lạc & Companions (Vietnamese Martyrs)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What family faith tradition do I want to make sure we never lose? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What family faith tradition do I want to make sure we never lose? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-25",
    "dateKey": "11-25",
    "title": "Bl. Luigi & Maria Beltrame Quattrocchi & St. Catherine of Alexandria",
    "category": "married_saints",
    "liturgicalNote": "Married Saints · First Beatified Married Couple (2001)",
    "coupleQuestion": {
      "en": "Bl. Luigi & Maria Beltrame Quattrocchi—the first married couple beatified together—lived extraordinary holiness in ordinary family life. How do I feel about the way we inspire each other's minds, dreams, and faith every day? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Honoring Bl. Luigi & Maria Beltrame Quattrocchi and St. Catherine of Alexandria, how do I feel about the conversations and friendships that sharpen my mind, deepen my prayer, and keep my heart alive? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-26",
    "dateKey": "11-26",
    "title": "St. John Berchmans",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "He strove to do ordinary things extraordinarily well. What ordinary moment with you do I want to cherish more deeply this week? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "He strove to do ordinary things extraordinarily well. What ordinary moment with you do I want to cherish more deeply this week? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-27",
    "dateKey": "11-27",
    "title": "Our Lady of the Miraculous Medal",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "\"O Mary, conceived without sin, pray for us who have recourse to thee.\" What specific grace am I asking Mary to intercede for in our marriage? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "\"O Mary, conceived without sin, pray for us who have recourse to thee.\" What specific grace am I asking Mary to intercede for in my priestly or consecrated vocation? WAMFAMA?"
    }
  },
  {
    "id": "fixed:11-28",
    "dateKey": "11-28",
    "title": "St. Catherine Labouré",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Catherine lived quietly and faithfully without seeking spotlight. How do I feel when my quiet efforts go unnoticed—do I need more appreciation from you? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Catherine lived quietly and faithfully without seeking spotlight. How do I feel when my quiet efforts go unnoticed—do I need more appreciation from you? HDIFTYT?"
    }
  },
  {
    "id": "fixed:11-29",
    "dateKey": "11-29",
    "title": "St. Saturninus",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "As the liturgical year draws to a close, what is the biggest lesson God has taught us as a couple this year? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "As the liturgical year draws to a close, what is the biggest lesson God has taught us in my vocation and community this year? HDIFAMA?"
    }
  },
  {
    "id": "fixed:11-30",
    "dateKey": "11-30",
    "title": "St. Andrew, Apostle (Bonifacio Day, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Feast of St. Andrew, Apostle · Bonifacio Day (PH)",
    "coupleQuestion": {
      "en": "Andrew immediately brought his brother Peter to Jesus. How have you brought me closer to Jesus in our marriage? WAMF writing this to you?"
    },
    "priestReligiousQuestion": {
      "en": "Andrew immediately brought his brother Peter to Jesus. How have you brought me closer to Jesus in my priestly or consecrated vocation? WAMF writing this to you?"
    }
  },
  {
    "id": "fixed:12-01",
    "dateKey": "12-01",
    "title": "St. Edmund Campion",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "As December begins, how do I feel about the pace and busyness of the coming Christmas season? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "As December begins, how do I feel about the pace and busyness of the coming Christmas season? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-02",
    "dateKey": "12-02",
    "title": "St. Bibiana",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one thing we can simplify this December so we don't lose sight of each other and Christ? HDIFAT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one thing we can simplify this December so we don't lose sight of each other and Christ? HDIFAT?"
    }
  },
  {
    "id": "fixed:12-03",
    "dateKey": "12-03",
    "title": "St. Francis Xavier",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of missions—how do I feel about our call as a WWME couple to be \"Gifted to Give\" this season? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of missions—how do I feel about our call as a WWME priest or religious to be \"Gifted to Give\" this season? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-04",
    "dateKey": "12-04",
    "title": "St. John Damascene",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John defended sacred images as windows to God. What memory or photograph of us feels like a \"window to God's grace\" for me? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John defended sacred images as windows to God. What memory or photograph of us feels like a \"window to God's grace\" for me? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-05",
    "dateKey": "12-05",
    "title": "St. Sabas",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about waiting in hope—what am I currently waiting for in my heart? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about waiting in hope—what am I currently waiting for in my heart? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-06",
    "dateKey": "12-06",
    "title": "St. Nicholas",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patron of secret generosity. What is one secret, thoughtful way I love surprising you—or love being surprised by you? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patron of secret generosity. What is one secret, thoughtful way I love surprising you—or love being surprised by you? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-07",
    "dateKey": "12-07",
    "title": "St. Ambrose",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. Ambrose helped guide St. Augustine home to God. Who has been an instrument of grace in our marriage this year? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. Ambrose helped guide St. Augustine home to God. Who has been an instrument of grace in my priestly or consecrated vocation this year? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-08",
    "dateKey": "12-08",
    "title": "Solemnity of the Immaculate Conception of the Blessed Virgin Mary",
    "category": "ph_holy_day",
    "liturgicalNote": "CBCP Holy Day of Obligation · Principal Patroness of the Philippines",
    "coupleQuestion": {
      "en": "Mary, Patroness of the Philippines, was preserved in grace to welcome Christ into the world. How can we make our marriage a purer, warmer \"home\" where Christ is welcomed every day? HDIFTYT?",
      "taglish": "Si Maria, Patrona ng Pilipinas, ay puspos ng grasya upang tanggapin si Kristo. Paano natin gagawing mas dalisay at mas mainit na tahanan ang ating pagsasama kung saan malugod na tinatanggap si Kristo araw-araw? HDIFTYT?",
      "ceb": "Si Maria, Patrona sa Pilipinas, puno sa grasya aron dawaton si Kristo. Unsaon nato paghimo sa atong kaminyoon nga mas putli ug mainiton nga \"panimalay\" diin gidawat si Kristo matag adlaw? HDIFTYT?",
      "hil": "Si Maria, Patrona sang Pilipinas, puno sang grasya agod batunon si Kristo. Paano naton mahimo ang aton pag-asawahay nga mas matinlo kag mainiton nga puluy-an diin ginabaton si Kristo adlaw-adlaw? HDIFTYT?",
      "bik": "Si Maria, Patrona kan Pilipinas, pano nin grasya tanganing akuon si Kristo. Pano ta gigibohon na mas malinig asin mainit na harong an satuyang pag-ibahan kun sain inaako si Kristo aroaldaw? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "Mary, Principal Patroness of the Philippines, was filled with grace to welcome Christ into the world. How can I make my heart and my rectory or community a warmer, purer \"home\" where Christ is welcomed each day? HDIFTYT?",
      "taglish": "Si Maria, Patrona ng Pilipinas, ay puspos ng grasya upang tanggapin si Kristo. Paano ko gagawing mas mainit at dalisay na tahanan ang aking puso at komunidad para kay Kristo araw-araw? HDIFTYT?",
      "ceb": "Si Maria, Patrona sa Pilipinas, puno sa grasya aron dawaton si Kristo. Unsaon nako paghimo sa akong kasingkasing ug komunidad nga mainiton ug putli nga puloy-anan alang kang Kristo matag adlaw? HDIFTYT?",
      "hil": "Si Maria, Patrona sang Pilipinas, puno sang grasya agod batunon si Kristo. Paano ko mahimo ang akon tagipusuon kag komunidad nga mainiton kag matinlo nga puluy-an para kay Kristo adlaw-adlaw? HDIFTYT?",
      "bik": "Si Maria, Patrona kan Pilipinas, pano nin grasya tanganing akuon si Kristo. Pano ko gigibohon na mainit asin malinig na harong an sakong puso asin komunidad para ki Kristo aroaldaw? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-09",
    "dateKey": "12-09",
    "title": "St. Juan Diego",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Our Lady told Juan Diego, \"Am I not here, I who am your Mother?\" When I feel anxious or small, how do you remind me that I am not alone? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Our Lady told Juan Diego, \"Am I not here, I who am your Mother?\" When I feel anxious or small, how do you remind me that I am not alone? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-10",
    "dateKey": "12-10",
    "title": "Our Lady of Loreto",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Patroness of the Holy House of Nazareth. What makes our house feel truly like a home to me? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Patroness of the Holy House of Nazareth. What makes my rectory or community house feel truly like a home to me? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-11",
    "dateKey": "12-11",
    "title": "St. Damasus I",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about how we balance gift-giving, spending, and true generosity during Christmas? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about how we balance gift-giving, spending, and true generosity during Christmas? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-12",
    "dateKey": "12-12",
    "title": "Feast of Our Lady of Guadalupe",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "Our Lady came to unite peoples and lift up the humble. Where do I long for healing or unity in our extended family this Christmas? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Our Lady came to unite peoples and lift up the humble. Where do I long for healing or unity in our extended family this Christmas? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-13",
    "dateKey": "12-13",
    "title": "St. Lucy",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "\"Lucy\" means light. In what way have you been a light to me during a dark or confusing time? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "\"Lucy\" means light. In what way have you been a light to me during a dark or confusing time? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-14",
    "dateKey": "12-14",
    "title": "St. John of the Cross",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "St. John wrote, \"In the evening of life, we will be judged on love alone.\" If I were to look back on our life together from its \"evening,\" what would matter most to me? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John wrote, \"In the evening of life, we will be judged on love alone.\" If I were to look back on our life together from its \"evening,\" what would matter most to me? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-15",
    "dateKey": "12-15",
    "title": "St. Virginia Centurione Bracelli",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about the way we prepare our hearts spiritually (not just logistically) for Christmas? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about the way we prepare our hearts spiritually (not just logistically) for Christmas? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-16",
    "dateKey": "12-16",
    "title": "Start of Simbang Gabi (Misa de Gallo, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Philippine Tradition · Opening of Simbang Gabi (Misa de Gallo)",
    "coupleQuestion": {
      "en": "As the nine-day dawn novena begins, what is the one deepest prayer intention I am carrying for us as a couple into Christmas? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "As the nine-day dawn novena of Simbang Gabi begins across the Philippines, what is the one deepest prayer intention I am carrying for my flock, my community, and my own heart into Christmas? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-17",
    "dateKey": "12-17",
    "title": "O Sapientia (O Wisdom)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "Where in our marriage or family life do I feel we most need God's wisdom right now? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "Where in my priestly or consecrated vocation or family life do I feel we most need God's wisdom right now? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-18",
    "dateKey": "12-18",
    "title": "O Adonai (O Sacred Lord)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When have I felt God powerfully rescue or guide us when we didn't know the way? WAMF recalling that?"
    },
    "priestReligiousQuestion": {
      "en": "When have I felt God powerfully rescue or guide us when we didn't know the way? WAMF recalling that?"
    }
  },
  {
    "id": "fixed:12-19",
    "dateKey": "12-19",
    "title": "O Radix Jesse (O Root of Jesse)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What family root or heritage brings me joy, and what pattern from my family of origin am I grateful we have healed or changed? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What family root or heritage brings me joy, and what pattern from my family of origin am I grateful we have healed or changed? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-20",
    "dateKey": "12-20",
    "title": "O Clavis David (O Key of David)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What \"key\" unlocks my heart most quickly when I am feeling closed off or guarded? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What \"key\" unlocks my heart most quickly when I am feeling closed off or guarded? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-21",
    "dateKey": "12-21",
    "title": "St. Peter Canisius / O Oriens (O Radiant Dawn)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What gives me fresh hope as we look toward the coming New Year? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "What gives me fresh hope as we look toward the coming New Year? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-22",
    "dateKey": "12-22",
    "title": "O Rex Gentium (O King of All Nations)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "How do I feel about letting Christ truly reign at the center of our marriage—not just on Sundays, but in every decision? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about letting Christ truly reign at the center of my priestly or consecrated vocation—not just on Sundays, but in every decision? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-23",
    "dateKey": "12-23",
    "title": "St. John of Kanty / O Emmanuel (God With Us)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "When did I feel \"Emmanuel—God with us\" most tangibly in our relationship this year? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "When did I feel \"Emmanuel—God with us\" most tangibly in my closest relationships this year? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-24",
    "dateKey": "12-24",
    "title": "Christmas Eve (Noche Buena)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "As we wait for the birth of Jesus tonight, what is my strongest feeling as I look at you and the life we have built together? WAMF writing this to you?"
    },
    "priestReligiousQuestion": {
      "en": "As we wait for the birth of Jesus tonight (Noche Buena), what is my strongest feeling as I look at the people and ministry God has placed in my life? WAMF writing this?"
    }
  },
  {
    "id": "fixed:12-25",
    "dateKey": "12-25",
    "title": "Solemnity of the Nativity of the Lord (Christmas)",
    "category": "ph_holy_day",
    "liturgicalNote": "CBCP Holy Day of Obligation",
    "coupleQuestion": {
      "en": "God became flesh and dwelt among us in humility and tenderness. What is the greatest gift you have been to me this year? HDIFTYT?",
      "taglish": "Nagkatawang-tao ang Diyos at nakipamuhay sa atin nang may kababaang-loob at pagsuyo. Ano ang pinakadakilang regalong naging ikaw sa akin ngayong taong ito? HDIFTYT?",
      "ceb": "Nahimong tawo ang Diyos ug mipuyo uban kanato sa mapaubsanong gugma. Unsa ang pinakadakong gasa nga nahimo ka alang kanako karong tuiga? HDIFTYT?",
      "hil": "Nangin tawo ang Diyos kag nagpuyo upod sa aton sa mapainubuson nga gugma. Ano ang pinakadakong regalo nga nangin ikaw sa akon sini nga tuig? HDIFTYT?",
      "bik": "Nagkatawang-tawo an Diyos asin nakipag-erok satuya nin may kapakumbabaan. Ano an pinakadakula mong regalo sa buhay ko ngonyan na taon? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "God became flesh and dwelt among us in humility and tenderness. What person, relationship, or moment of grace has been God's greatest Christmas gift to my priestly or consecrated heart this year? HDIFTYT?",
      "taglish": "Nagkatawang-tao ang Diyos at nakipamuhay sa atin nang may pagsuyo. Sinong tao o anong sandali ng grasya ang pinakadakilang regalo ng Diyos sa aking bokasyon ngayong taon? HDIFTYT?",
      "ceb": "Nahimong tawo ang Diyos ug mipuyo uban kanato. Kinsang tawo o unsang gutlo sa grasya ang pinakadakong gasa sa Diyos sa akong bokasyon karong tuiga? HDIFTYT?",
      "hil": "Nangin tawo ang Diyos kag nagpuyo upod sa aton. Sin-o nga tawo ukon ano nga tinion sang grasya ang pinakadakong regalo sang Diyos sa akon bokasyon sini nga tuig? HDIFTYT?",
      "bik": "Nagkatawang-tawo an Diyos asin nakipag-erok satuya. Siisay na tawo o anong oras nin grasya an pinakadakula na regalo kan Diyos sa sakong bokasyon ngonyan na taon? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-26",
    "dateKey": "12-26",
    "title": "St. Stephen, First Martyr",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "St. Stephen forgave even as he suffered. Is there anything from this past year I want to forgive or ask forgiveness for so we enter the New Year with clean hearts? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "St. Stephen forgave even as he suffered. Is there anything from this past year I want to forgive or ask forgiveness for so we enter the New Year with clean hearts? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-27",
    "dateKey": "12-27",
    "title": "Feast of St. John, Apostle & Evangelist",
    "category": "married_saints",
    "liturgicalNote": "Feast · The Beloved Disciple & Patron of Friendship and Love",
    "coupleQuestion": {
      "en": "The \"beloved disciple\" who rested his head on Jesus' chest. When do I feel most deeply rested and safe in your embrace? WAMFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "St. John was the \"beloved disciple\" who rested his head on Jesus' chest. When do I feel most deeply rested, safe, and loved in Christ's presence and among my closest friends in ministry? WAMFAMA?"
    }
  },
  {
    "id": "fixed:12-28",
    "dateKey": "12-28",
    "title": "Feast of the Holy Innocents",
    "category": "daily_ordinary",
    "liturgicalNote": "Liturgical Feast",
    "coupleQuestion": {
      "en": "How do I feel about our call to protect, nurture, and cherish life and the vulnerable around us? HDIFAMA?"
    },
    "priestReligiousQuestion": {
      "en": "How do I feel about our call to protect, nurture, and cherish life and the vulnerable around us? HDIFAMA?"
    }
  },
  {
    "id": "fixed:12-29",
    "dateKey": "12-29",
    "title": "St. Thomas Becket",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "What is one bold commitment I want to make for our marriage in the coming year? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "What is one bold commitment I want to make for my priestly or consecrated vocation in the coming year? HDIFTYT?"
    }
  },
  {
    "id": "fixed:12-30",
    "dateKey": "12-30",
    "title": "St. Roger of Barletta (Rizal Day, PH)",
    "category": "philippine_feast",
    "liturgicalNote": "Rizal Day (PH) · St. Roger of Barletta",
    "coupleQuestion": {
      "en": "What are three moments from this year where I felt closest to you? WAMF recalling them?"
    },
    "priestReligiousQuestion": {
      "en": "What are three moments from this year where I felt closest to you? WAMF recalling them?"
    }
  },
  {
    "id": "fixed:12-31",
    "dateKey": "12-31",
    "title": "St. Sylvester I (New Year's Eve)",
    "category": "daily_ordinary",
    "coupleQuestion": {
      "en": "As this year closes, what do I want to thank God for in you, and what do I feel as we step hand in hand into a brand-new year? HDIFTYT?"
    },
    "priestReligiousQuestion": {
      "en": "As this year closes, what do I want to thank God for in the people who walked beside me, and what do I feel stepping into a brand-new year of ministry? HDIFTYT?"
    }
  }
];

export const FIXED_FEAST_MAP: Record<string, FeastDialogueEntry> = Object.fromEntries(
  FIXED_FEAST_ENTRIES.filter((e) => Boolean(e.dateKey)).map((e) => [e.dateKey as string, e])
);

export const MOVABLE_FEAST_MAP: Record<string, FeastDialogueEntry> = Object.fromEntries(
  MOVABLE_FEAST_ENTRIES.map((e) => [e.id, e])
);
