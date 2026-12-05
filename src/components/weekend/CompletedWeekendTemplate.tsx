'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarHeart,
  Camera,
  Check,
  CheckCircle2,
  Church,
  Coins,
  Copy,
  Crown,
  Edit3,
  Heart,
  HeartHandshake,
  ImagePlus,
  MapPin,
  MessageCircleHeart,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { SEED_WEEKEND_TEAMS, SEED_WEEKENDS } from '@/lib/seed-data';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { SundayProgramCard } from '@/components/weekend/SundayProgramCard';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { WeekendFinancialReportModal } from '@/components/weekend/WeekendFinancialReportModal';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { getWeekendFinancialPermissions } from '@/lib/weekend-financial-report';
import { purgeWeekendEphemeralContactsInFirestore } from '@/lib/firebase-sync';
import {
  formatTeamRoleLabel,
  formatWeekendName,
  formatWeekendTitleName,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import type { TeamRoleType } from '@/types/communio';

const TEAM_ROLE_OPTIONS: Array<{ value: TeamRoleType; label: string }> = [
  { value: 'set_1', label: '1st Set Presenting Couple' },
  { value: 'set_2', label: '2nd Set Presenting Couple' },
  { value: 'set_3_mentor', label: '3rd Set Presenting Couple (Mentor)' },
  { value: 'presenting_priest', label: 'Presenting Priest' },
  { value: 'coordinators', label: 'Coordinating Couple' },
  { value: 'bell_ringer', label: 'Bell Ringers' },
  { value: 'sacristan', label: 'Supplies / Sacristan' },
  { value: 'registration_team', label: 'Registration Team' },
];

interface BatchClassmate {
  id: string;
  name: string;
  entityType: 'couple' | 'clergy_religious';
  parish: string;
  loveCircle: string;
  highlightRole?: string;
}

interface BatchMemory {
  id: string;
  author: string;
  momentTag: string;
  message: string;
  postedAt: string;
}

interface BatchGalleryPhoto {
  id: string;
  url: string;
  caption: string;
  dateLabel: string;
}

const TEAM_ROLE_TITLES: Record<TeamRoleType, string> = {
  set_1: '1st Set Presenting Couple',
  set_2: '2nd Set Presenting Couple',
  set_3_mentor: '3rd Set Mentor Couple',
  presenting_priest: 'Presenting Team Priest',
  coordinators: 'Coordinating Couple',
  bell_ringer: 'Bell Ringers',
  sacristan: 'Supplies / Sacristan',
  registration_team: 'Registration Team',
};

const MARCH_2019_CLASSMATES: BatchClassmate[] = [
  {
    id: 'm19-1',
    name: 'Jonathan❤️Eden',
    entityType: 'couple',
    parish: 'Diocese of Parañaque',
    loveCircle: 'BF Homes Love Circle',
    highlightRole: 'Current ZET Couple',
  },
  {
    id: 'm19-2',
    name: 'Carlo❤️Mina Delgado',
    entityType: 'couple',
    parish: 'Presentation of the Child Jesus, BF Homes',
    loveCircle: 'BF Homes Love Circle',
  },
  {
    id: 'm19-3',
    name: 'Doods❤️Rochelle Albis',
    entityType: 'couple',
    parish: "St. Andrew's Cathedral, Parañaque",
    loveCircle: 'Cathedral Living Cell',
  },
  {
    id: 'm19-4',
    name: 'Dennis❤️Joy Pascual',
    entityType: 'couple',
    parish: 'San Antonio de Padua, Better Living',
    loveCircle: 'Better Living Love Circle',
  },
  {
    id: 'm19-5',
    name: 'Fr. Willie Ramos',
    entityType: 'clergy_religious',
    parish: 'Our Lady of Peace, San Dionisio',
    loveCircle: 'Diocesan Clergy Circle',
    highlightRole: 'Batch Priest Classmate',
  },
];

const MARCH_2019_MEMORIES: BatchMemory[] = [
  {
    id: 'mem-1',
    author: 'Jonathan❤️Eden',
    momentTag: 'First 10/10 Dialogue',
    message:
      'We still remember the quiet of Villa Silvina on Saturday morning when we exchanged our very first love letters. That single 10/10 dialogue changed how we listen to each other forever.',
    postedAt: 'March 2019',
  },
  {
    id: 'mem-2',
    author: 'Carlo❤️Mina Delgado',
    momentTag: 'Saturday Night Renewal of Vows',
    message:
      'Looking into each other’s eyes during the Renewal of Marriage Vows felt like our wedding day all over again—only deeper, more honest, and filled with grace.',
    postedAt: 'March 2019',
  },
  {
    id: 'mem-3',
    author: 'Doods❤️Rochelle Albis',
    momentTag: 'Sunday Salubong',
    message:
      'Walking out into the Sunday Salubong with the DOP community cheering and singing for us brought tears to our eyes. We walked in as two tired spouses and walked out as part of a family.',
    postedAt: 'March 2019',
  },
];

interface CompletedWeekendTemplateProps {
  weekendId: string;
}

export function CompletedWeekendTemplate({ weekendId }: CompletedWeekendTemplateProps) {
  const router = useRouter();
  const { canEdit: checkEdit, isZET, profile } = usePermissions();
  const canEdit = checkEdit('weekends');

  const activeRole = useCommunioStore((s) => s.activeRole);
  const storeWeekends = useCommunioStore((s) => s.weekends);
  const storeTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const updateWeekendClassPhoto = useCommunioStore((s) => s.updateWeekendClassPhoto);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const reassignTeamAssignment = useCommunioStore((s) => s.reassignTeamAssignment);
  const removeTeamAssignmentById = useCommunioStore((s) => s.removeTeamAssignmentById);
  const purgeWeekendEphemeralContacts = useCommunioStore(
    (s) => s.purgeWeekendEphemeralContacts
  );

  const canPurgeEphemeral = isZET || activeRole === 'pillar_weekend';
  const financialPerms = getWeekendFinancialPermissions(activeRole);
  const [financialModalOpen, setFinancialModalOpen] = useState(false);
  const [weekendEditorOpen, setWeekendEditorOpen] = useState(false);
  const [weekendEditorInitialEdit, setWeekendEditorInitialEdit] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editRoleType, setEditRoleType] = useState<TeamRoleType>('set_1');
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberPhone, setEditMemberPhone] = useState('');
  const [addingTeamRole, setAddingTeamRole] = useState(false);
  const [newTeamRoleType, setNewTeamRoleType] = useState<TeamRoleType>('presenting_priest');
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamPhone, setNewTeamPhone] = useState('');
  const [teamRevisionBanner, setTeamRevisionBanner] = useState<string | null>(null);
  const [purgingContacts, setPurgingContacts] = useState(false);
  const [purgeResultMessage, setPurgeResultMessage] = useState<string | null>(null);

  const flashTeamBanner = (msg: string) => {
    setTeamRevisionBanner(msg);
    setTimeout(() => setTeamRevisionBanner(null), 4000);
  };

  // Merge store weekends with SEED_WEEKENDS so newly added historical batches (like wknd-mar-19) are always resolvable
  const allWeekends = useMemo(() => {
    const map = new Map(storeWeekends.map((w) => [w.id, w]));
    for (const sw of SEED_WEEKENDS) {
      if (!map.has(sw.id)) map.set(sw.id, sw);
    }
    return Array.from(map.values());
  }, [storeWeekends]);

  const completedWeekends = useMemo(
    () =>
      allWeekends
        .filter((w) => w.status === 'completed')
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [allWeekends]
  );

  const weekend =
    allWeekends.find((w) => w.id === weekendId) ??
    completedWeekends[0] ??
    SEED_WEEKENDS.find((w) => w.id === 'wknd-mar-19')!;

  const nextUpcoming = getNextUpcomingWeekend(allWeekends);
  const titleName = formatWeekendTitleName(weekend.startDate);
  const startYear = Number(weekend.startDate.slice(0, 4)) || 2019;
  const currentYear = new Date().getFullYear();
  const yearsSince = Math.max(0, currentYear - startYear);

  // Resolve Presenting Team for this batch
  const batchTeam = useMemo(() => {
    const fromStore = storeTeams.filter((t) => t.weekendId === weekend.id);
    if (fromStore.length > 0) return fromStore;
    return SEED_WEEKEND_TEAMS.filter((t) => t.weekendId === weekend.id);
  }, [storeTeams, weekend.id]);

  // Resolve Classmates (combine March 2019 seed classmates with any communityProfiles matching this batchNumber)
  const classmates = useMemo<BatchClassmate[]>(() => {
    const fromProfiles: BatchClassmate[] = communityProfiles
      .filter((p) => p.batchNumber === weekend.batchNumber)
      .map((p) => ({
        id: p.id,
        name: p.displayName,
        entityType: p.entityType,
        parish: p.homeParish,
        loveCircle: 'WWME DOP Community',
        highlightRole: p.id === 'cp-master-zet' ? 'Current ZET Couple' : undefined,
      }));

    if (weekend.id === 'wknd-mar-19') {
      const existingNames = new Set(fromProfiles.map((c) => c.name.toLowerCase()));
      const extras = MARCH_2019_CLASSMATES.filter(
        (m) => !existingNames.has(m.name.toLowerCase())
      );
      return [...fromProfiles, ...extras];
    }
    return fromProfiles;
  }, [communityProfiles, weekend.batchNumber, weekend.id]);

  // Local interactive states for Memories, Gallery, and Share Link
  const [memories, setMemories] = useState<BatchMemory[]>(() =>
    weekend.id === 'wknd-mar-19'
      ? MARCH_2019_MEMORIES
      : [
          {
            id: `mem-default-${weekend.id}`,
            author: 'Batch Classmates',
            momentTag: 'Weekend Grace',
            message: `Grateful for the gift of our ${titleName} Weekend at ${weekend.venueName}. Share your favorite moment or 10/10 reflection below!`,
            postedAt: weekend.startDate.slice(0, 7),
          },
        ]
  );
  const [newMemoryAuthor, setNewMemoryAuthor] = useState(profile.coupleNickname || 'Jonathan❤️Eden');
  const [newMemoryTag, setNewMemoryTag] = useState('Favorite Moment');
  const [newMemoryText, setNewMemoryText] = useState('');

  const [gallery, setGallery] = useState<BatchGalleryPhoto[]>([
    {
      id: 'gal-class',
      url: weekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg',
      caption: `${titleName} Weekend Official Class Photo`,
      dateLabel: weekend.startDate,
    },
  ]);

  const [copiedLink, setCopiedLink] = useState(false);
  const classPhotoRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const handleClassPhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateWeekendClassPhoto(weekend.id, reader.result);
        setGallery((prev) =>
          prev.map((g, idx) => (idx === 0 ? { ...g, url: reader.result as string } : g))
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGalleryUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setGallery((prev) => [
          ...prev,
          {
            id: `gal-${Date.now()}`,
            url: reader.result as string,
            caption: file.name.replace(/\.[^.]+$/, ''),
            dateLabel: new Date().toISOString().slice(0, 10),
          },
        ]);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddMemory = (e: FormEvent) => {
    e.preventDefault();
    if (!newMemoryText.trim()) return;
    setMemories((prev) => [
      {
        id: `mem-${Date.now()}`,
        author: newMemoryAuthor.trim() || 'Encountered Couple',
        momentTag: newMemoryTag.trim() || 'Reflection',
        message: newMemoryText.trim(),
        postedAt: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      },
      ...prev,
    ]);
    setNewMemoryText('');
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const handlePurgeEphemeralContacts = async () => {
    setPurgingContacts(true);
    setPurgeResultMessage(null);
    try {
      const localRes = purgeWeekendEphemeralContacts(weekend.id);
      const batchProfileIds = Array.from(
        new Set([
          ...weekendRosters
            .filter((r) => r.weekendId === weekend.id)
            .map((r) => r.participantId),
          ...communityProfiles
            .filter(
              (p) =>
                typeof p.batchNumber === 'number' &&
                p.batchNumber === weekend.batchNumber
            )
            .map((p) => p.id),
        ])
      );
      const fsRes = await purgeWeekendEphemeralContactsInFirestore(
        weekend.id,
        batchProfileIds
      );
      let apiPurged = 0;
      try {
        const apiResp = await fetch('/api/weekend/purge-ephemeral-contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ weekendId: weekend.id }),
        });
        if (apiResp.ok) {
          const json = (await apiResp.json()) as {
            purgedCandidates?: number;
            purgedProfiles?: number;
          };
          apiPurged = (json.purgedCandidates ?? 0) + (json.purgedProfiles ?? 0);
        }
      } catch {
        // Offline / pure Firestore Spark mode
      }
      const total =
        localRes.purgedCandidates + localRes.purgedProfiles + fsRes.purgedCount + apiPurged;
      setPurgeResultMessage(
        total > 0
          ? `Purged temporary contact numbers/carpool notes across ${localRes.purgedCandidates} candidate record(s), ${localRes.purgedProfiles} roster profile(s), and ${fsRes.purgedCount} Firestore record(s). Retained opt-in contacts were preserved.`
          : 'All temporary participant phone numbers & carpool addresses for this Weekend are already cleared under RA 10173.'
      );
    } finally {
      setPurgingContacts(false);
    }
  };

  // Next Annual Batch Reunion date (same month/day in current or next year)
  const monthDay = weekend.startDate.slice(5);
  const nextReunionYear = currentYear >= startYear ? currentYear + 1 : startYear + 1;
  const nextReunionDate = `${nextReunionYear}-${monthDay}`;

  return (
    <div className="space-y-6">
      {/* Top Navigation & Completed Batch Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/member-portal"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Member Portal
          </Link>
          <EntityTagButton
            variant="teal"
            size="sm"
            target={{
              kind: 'weekend',
              weekendId: weekend.id,
              weekendDate: weekend.startDate,
              batchNumber: weekend.batchNumber,
            }}
          >
            Completed Weekend
          </EntityTagButton>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Switch Completed Weekend"
            value={weekend.id}
            onChange={(e) => router.push(`/weekends/${e.target.value}`)}
            className="w-auto min-w-[215px] text-xs"
          >
            {[...completedWeekends]
              .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
              .map((cw) => (
                <option key={cw.id} value={cw.id}>
                  {formatWeekendName(cw.startDate)}
                </option>
              ))}
          </Select>
          <Link
            href={`/weekend-admin-report?weekendId=${weekend.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-3 text-xs font-bold text-amber-950 hover:bg-[#F0B323]/35 transition-colors"
          >
            Admin Report
          </Link>
          {financialPerms.canViewReport && (
            <button
              type="button"
              onClick={() => setFinancialModalOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#CB333B]/35 bg-[#CB333B]/10 px-3 text-xs font-bold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
            >
              <Coins className="h-3.5 w-3.5" />
              Financial Report
            </button>
          )}
          <ChangeHistoryButton
            entryId={weekend.id}
            entryLabel={formatWeekendName(weekend.startDate)}
            className="border border-[#00A3AD]/35 bg-[#00A3AD]/10 text-[#007a82]"
          />
          {canEdit && (
            <Button
              size="sm"
              variant="teal"
              onClick={() => {
                setWeekendEditorInitialEdit(true);
                setWeekendEditorOpen(true);
              }}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Weekend &amp; Roster
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={handleCopyShareLink}>
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Link Copied!' : 'Share Page'}
          </Button>
        </div>
      </div>

      {/* 1. FULL-BLEED CLASS PHOTO HERO BANNER */}
      <Card accentStrip="yellow" className="overflow-hidden">
        <div className="relative h-64 w-full bg-slate-900 sm:h-80 md:h-[360px]">
          <img
            src={weekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg'}
            alt={`${titleName} Weekend Class Photo`}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/35 to-transparent" />

          {/* Top-Right Anniversary Pill */}
          <div className="absolute right-4 top-4 flex flex-wrap items-center gap-2">
            {yearsSince > 0 && (
              <EntityTagButton
                variant="gold"
                size="sm"
                icon={<Sparkles className="h-3.5 w-3.5 text-[#CB333B]" />}
                target={{
                  kind: 'weekend',
                  weekendId: weekend.id,
                  weekendDate: weekend.startDate,
                  batchNumber: weekend.batchNumber,
                }}
              >
                {yearsSince} {yearsSince === 1 ? 'Year' : 'Years'} of Living in Love
              </EntityTagButton>
            )}
          </div>

          {/* Bottom Hero Content */}
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <EntityTagButton
                    variant="teal"
                    size="sm"
                    icon={<Camera className="h-3.5 w-3.5" />}
                    target={{
                      kind: 'weekend',
                      weekendId: weekend.id,
                      weekendDate: weekend.startDate,
                      batchNumber: weekend.batchNumber,
                    }}
                  >
                    {formatWeekendName(weekend.startDate)} • Completed
                  </EntityTagButton>
                  {weekend.id === 'wknd-mar-19' && (
                    <EntityTagButton
                      variant="royal"
                      size="sm"
                      icon={<Crown className="h-3 w-3 text-[#F0B323]" />}
                      target={{
                        kind: 'dossier',
                        displayName: 'Jonathan❤️Eden',
                      }}
                    >
                      Home Weekend of Current ZET (Jonathan❤️Eden)
                    </EntityTagButton>
                  )}
                </div>
                <h1 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {titleName} Weekend
                </h1>
                <p className="flex flex-wrap items-center gap-2 text-xs text-white/90">
                  <MapPin className="h-3.5 w-3.5 text-[#F0B323] shrink-0" />
                  <span>{weekend.venueName}</span>
                  <span>•</span>
                  <span>
                    {weekend.startDate} to {weekend.endDate}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <AddToCalendarButton
                  variant="default"
                  event={{
                    id: `reunion-${weekend.id}-${nextReunionYear}`,
                    title: `${formatWeekendName(weekend.startDate)} Annual Reunion`,
                    startDatetime: nextReunionDate,
                    endDatetime: nextReunionDate,
                    venueName: weekend.venueName,
                    description: `Annual Reunion for ${formatWeekendName(weekend.startDate)}!`,
                  }}
                />
                {canEdit && (
                  <>
                    <input
                      ref={classPhotoRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleClassPhotoUpload}
                    />
                    <Button
                      size="sm"
                      variant="gold"
                      onClick={() => classPhotoRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Replace Class Photo
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 2. MAIN CONTENT GRID (2/3 Left: Classmates, Memories & Gallery | 1/3 Right: Presenting Team & Milestones) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        {/* LEFT 2 COLUMNS */}
        <div className="space-y-6 lg:col-span-2">
          {/* Batch Classmates & Community Roster */}
          <Card accentStrip="red">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-[#CB333B]" />
                    Our Batch Classmates ({classmates.length})
                  </CardTitle>
                  <CardDescription>
                    Couples, priests, and religious who shared the {titleName} Weekend journey together.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setWeekendEditorInitialEdit(false);
                        setWeekendEditorOpen(true);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5 text-[#00A3AD]" />
                      Revise Roster &amp; Roles
                    </Button>
                  )}
                  {nextUpcoming && (
                    <InviteCoupleReligiousButton weekend={nextUpcoming} variant="compact" />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {classmates.map((c) => {
                const isZet = c.highlightRole === 'Current ZET Couple';
                const profileId = c.id.startsWith('m19-') ? undefined : c.id;
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isZet
                        ? 'border-[#F0B323] bg-[#F0B323]/12 ring-1 ring-[#F0B323]/40'
                        : 'border-gray-100 bg-[#FAFAF8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <EntityTagButton
                        variant={c.entityType === 'clergy_religious' ? 'teal' : 'default'}
                        size="sm"
                        showChevron
                        icon={
                          c.entityType === 'clergy_religious' ? (
                            <Church className="h-3.5 w-3.5 text-[#00A3AD]" />
                          ) : (
                            <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                          )
                        }
                        target={{
                          kind: 'profile',
                          profileId,
                          displayName: c.name,
                          fallbackParish: c.parish,
                          fallbackSubtitle: `${titleName} Weekend Classmate`,
                        }}
                      >
                        {c.name}
                      </EntityTagButton>
                      {c.highlightRole && (
                        <EntityTagButton
                          variant={isZet ? 'yellow' : 'teal'}
                          icon={isZet ? <Crown className="h-3 w-3 text-[#CB333B]" /> : undefined}
                          target={
                            isZet
                              ? { kind: 'dossier', displayName: c.name }
                              : {
                                  kind: 'profile',
                                  profileId,
                                  displayName: c.name,
                                  fallbackParish: c.parish,
                                }
                          }
                        >
                          {c.highlightRole}
                        </EntityTagButton>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-[#53565A]/80 truncate">{c.parish}</p>
                    <div className="mt-1.5">
                      <EntityTagButton
                        variant="teal"
                        target={{ kind: 'love_circle', name: c.loveCircle }}
                      >
                        {c.loveCircle}
                      </EntityTagButton>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Interactive Batch Memory Book & Gratitude Wall */}
          <Card accentStrip="teal">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircleHeart className="h-5 w-5 text-[#00A3AD]" />
                Weekend Memories &amp; Gratitude Wall
              </CardTitle>
              <CardDescription>
                Relive our favorite moments from {titleName} Weekend and add new reflections or anniversary greetings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {memories.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <EntityTagButton
                          variant="default"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: m.author,
                            fallbackSubtitle: `${titleName} Weekend Batchmate`,
                          }}
                        >
                          {m.author}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="yellow"
                          target={{
                            kind: 'info',
                            title: m.momentTag,
                            category: `${titleName} Weekend Memory`,
                            subtitle: `${m.author} • ${m.postedAt}`,
                            accentStrip: 'yellow',
                            summary: m.message,
                            tags: [
                              {
                                label: m.author,
                                variant: 'red',
                                target: { kind: 'profile', displayName: m.author },
                              },
                              {
                                label: `${formatWeekendName(weekend.startDate)} Weekend`,
                                variant: 'teal',
                                target: {
                                  kind: 'weekend',
                                  weekendId: weekend.id,
                                  weekendDate: weekend.startDate,
                                  batchNumber: weekend.batchNumber,
                                },
                              },
                            ],
                          }}
                        >
                          {m.momentTag}
                        </EntityTagButton>
                      </div>
                      <span className="text-[11px] text-[#53565A]/65">{m.postedAt}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#53565A]/90 sm:text-sm">
                      &ldquo;{m.message}&rdquo;
                    </p>
                  </div>
                ))}
              </div>

              {/* Add a New Memory Form */}
              <form
                onSubmit={handleAddMemory}
                className="rounded-xl border border-[#00A3AD]/25 bg-white p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-[#53565A]">
                  Share a Memory or Anniversary Reflection
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Input
                    value={newMemoryAuthor}
                    onChange={(e) => setNewMemoryAuthor(e.target.value)}
                    placeholder="Your Couple / Priest Name"
                  />
                  <Input
                    value={newMemoryTag}
                    onChange={(e) => setNewMemoryTag(e.target.value)}
                    placeholder="Moment (e.g., Sunday Salubong, Renewal of Vows)"
                  />
                </div>
                <Textarea
                  rows={2}
                  required
                  value={newMemoryText}
                  onChange={(e) => setNewMemoryText(e.target.value)}
                  placeholder="Write a favorite memory, favorite talk takeaway, or blessing for our batchmates..."
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="primary">
                    <Send className="h-3.5 w-3.5 text-[#F0B323]" />
                    Post to Memory Wall
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Batch Photo Album & Gallery */}
          <Card accentStrip="orange">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Camera className="h-5 w-5 text-[#F68D2E]" />
                    Batch Photo Album ({gallery.length})
                  </CardTitle>
                  <CardDescription>
                    Class photo, Saturday night renewal, Sunday Salubong, and reunion snapshots.
                  </CardDescription>
                </div>
                <div>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleGalleryUpload}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => galleryInputRef.current?.click()}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Add Batch Photo
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {gallery.map((photo) => (
                  <div
                    key={photo.id}
                    className="overflow-hidden rounded-xl border border-gray-100 bg-[#FAFAF8]"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-[#53565A] truncate">{photo.caption}</span>
                      <span className="shrink-0 text-[11px] text-[#53565A]/65">{photo.dateLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: PRESENTING TEAM TRIBUTE & MILESTONES */}
        <div className="space-y-6">
          {/* Presenting Team Tribute (with one-click ZET replace/role revision) */}
          <Card accentStrip="yellow">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                    Our Presenting Team
                  </CardTitle>
                  <CardDescription>
                    With deep gratitude to the couples &amp; priest who gave us our {titleName} Weekend.
                  </CardDescription>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingTeamRole((v) => !v);
                      setEditingTeamId(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#006b73] hover:bg-[#00A3AD] hover:text-white transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    {addingTeamRole ? 'Cancel' : 'Add Role'}
                  </button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {teamRevisionBanner && (
                <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{teamRevisionBanner}</span>
                </div>
              )}

              {canEdit && addingTeamRole && (
                <div className="rounded-xl border border-[#00A3AD] bg-[#00A3AD]/[0.04] p-3 space-y-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-xs">Role</label>
                    <select
                      value={newTeamRoleType}
                      onChange={(e) => setNewTeamRoleType(e.target.value as TeamRoleType)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {TEAM_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <RosterNameAutocomplete
                    label="Couple or Priest Name"
                    entityFilter={newTeamRoleType === 'presenting_priest' ? 'clergy_religious' : 'all'}
                    value={newTeamName}
                    placeholder="Search roster or type name..."
                    onChange={(name, phone) => {
                      setNewTeamName(name);
                      if (phone !== undefined) setNewTeamPhone(phone);
                    }}
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAddingTeamRole(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!newTeamName.trim()}
                      onClick={() => {
                        updateTeamAssignment(
                          weekend.id,
                          newTeamRoleType,
                          newTeamName.trim(),
                          newTeamPhone
                        );
                        flashTeamBanner(
                          `Assigned ${newTeamName.trim()} as ${formatTeamRoleLabel(newTeamRoleType)}.`
                        );
                        setNewTeamName('');
                        setNewTeamPhone('');
                        setAddingTeamRole(false);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-3 py-1 text-[11px] font-semibold text-white"
                    >
                      <Check className="h-3 w-3" />
                      Save Role
                    </button>
                  </div>
                </div>
              )}

              {batchTeam.length === 0 ? (
                <p className="text-xs text-[#53565A]/75">
                  Presenting Team roster not yet archived for this batch.
                  {canEdit ? ' Click Add Role above to assign the Presenting Team & Priest.' : ''}
                </p>
              ) : (
                batchTeam.map((tm) => {
                  const isEditingThis = editingTeamId === tm.id;
                  const existsInStore = storeTeams.some((st) => st.id === tm.id);

                  if (isEditingThis && canEdit) {
                    return (
                      <div
                        key={tm.id}
                        className="rounded-xl border-2 border-[#00A3AD] bg-white p-3 space-y-2 text-xs shadow-xs"
                      >
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1 text-xs">
                            Role
                          </label>
                          <select
                            value={editRoleType}
                            onChange={(e) => setEditRoleType(e.target.value as TeamRoleType)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            {TEAM_ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <RosterNameAutocomplete
                          label="Replace or Edit Name"
                          entityFilter={
                            editRoleType === 'presenting_priest' ? 'clergy_religious' : 'all'
                          }
                          value={editMemberName}
                          placeholder="Search roster or type corrected name..."
                          onChange={(name, phone) => {
                            setEditMemberName(name);
                            if (phone !== undefined) setEditMemberPhone(phone);
                          }}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (existsInStore) {
                                removeTeamAssignmentById(tm.id);
                              } else {
                                updateTeamAssignment(weekend.id, tm.roleType, '', '');
                              }
                              flashTeamBanner(`Removed ${tm.coupleOrPriestName} from ${TEAM_ROLE_TITLES[tm.roleType]}.`);
                              setEditingTeamId(null);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingTeamId(null)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={!editMemberName.trim()}
                              onClick={() => {
                                if (existsInStore) {
                                  reassignTeamAssignment(tm.id, {
                                    weekendId: weekend.id,
                                    roleType: editRoleType,
                                    coupleOrPriestName: editMemberName.trim(),
                                    contactPhone: editMemberPhone,
                                  });
                                } else {
                                  updateTeamAssignment(
                                    weekend.id,
                                    editRoleType,
                                    editMemberName.trim(),
                                    editMemberPhone
                                  );
                                }
                                flashTeamBanner(
                                  `Updated ${formatTeamRoleLabel(editRoleType)} to ${editMemberName.trim()}.`
                                );
                                setEditingTeamId(null);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              <Check className="h-3 w-3" />
                              Save
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={tm.id}
                      className="rounded-xl border border-gray-100 bg-[#FAFAF8] px-3.5 py-2.5 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CB333B]">
                          {TEAM_ROLE_TITLES[tm.roleType]}
                        </p>
                        <div className="mt-1.5">
                          <EntityTagButton
                            variant={tm.roleType === 'presenting_priest' ? 'teal' : 'default'}
                            size="sm"
                            showChevron
                            target={{
                              kind: 'profile',
                              displayName: tm.coupleOrPriestName,
                              fallbackSubtitle: `${TEAM_ROLE_TITLES[tm.roleType]} • ${titleName}`,
                            }}
                          >
                            {tm.coupleOrPriestName}
                          </EntityTagButton>
                        </div>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingTeamRole(false);
                            setEditingTeamId(tm.id);
                            setEditRoleType(tm.roleType);
                            setEditMemberName(tm.coupleOrPriestName);
                            setEditMemberPhone(tm.contactPhone);
                          }}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] transition-colors"
                          title="Replace name or change role"
                        >
                          <Edit3 className="h-3 w-3" />
                          Replace
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Batch Milestones & Reunion Timeline */}
          <Card accentStrip="red">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarHeart className="h-4 w-4 text-[#CB333B]" />
                Batch Milestones &amp; Reunions
              </CardTitle>
              <CardDescription>
                Key chapters of our {formatWeekendName(weekend.startDate)} journey.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  date: `${weekend.startDate} – ${weekend.endDate}`,
                  title: 'Original Marriage Encounter Weekend',
                  note: weekend.venueName,
                  done: true,
                },
                {
                  date: `${startYear} (1 Week Later)`,
                  title: '4th-Night / 1st Reunion',
                  note: 'Reconnected with our Presenting Team & launched our 90-Day Dialogue Journey',
                  done: true,
                },
                {
                  date: `${startYear + 5}`,
                  title: '5th Weekend Anniversary Gathering',
                  note: 'Celebrated 5 years of living our best life in love',
                  done: currentYear >= startYear + 5,
                },
                {
                  date: nextReunionDate,
                  title: `Next Annual ${formatWeekendName(weekend.startDate)} Reunion`,
                  note: 'Potluck fellowship & 10/10 dialogue renewal',
                  done: false,
                },
              ].map((ms) => (
                <div
                  key={ms.title}
                  className="flex items-start gap-2.5 border-l-2 border-[#F0B323] pl-3"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="text-[11px] font-semibold text-[#CB333B]">{ms.date}</span>
                    <p className="text-xs font-semibold text-[#53565A]">{ms.title}</p>
                    <p className="text-[11px] text-[#53565A]/75">{ms.note}</p>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <AddToCalendarButton
                  variant="default"
                  className="w-full"
                  event={{
                    id: `reunion-card-${weekend.id}-${nextReunionYear}`,
                    title: `${formatWeekendName(weekend.startDate)} Annual Reunion`,
                    startDatetime: nextReunionDate,
                    endDatetime: nextReunionDate,
                    venueName: weekend.venueName,
                    description: `Annual Reunion for ${formatWeekendName(weekend.startDate)}!`,
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {canPurgeEphemeral && (
            <Card accentStrip="teal">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
                  RA 10173 Post-Weekend Privacy
                </CardTitle>
                <CardDescription>
                  Automatically clears temporary candidate phone numbers &amp; carpool notes for participants who did not opt to retain their mobile post-Weekend.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={purgingContacts}
                  onClick={handlePurgeEphemeralContacts}
                  className="w-full border-[#00A3AD]/40 text-[#006b73] hover:bg-[#00A3AD]/10"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#CB333B]" />
                  {purgingContacts
                    ? 'Purging Temporary Contacts...'
                    : 'Purge Temporary Weekend Contacts (RA 10173)'}
                </Button>
                {purgeResultMessage && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
                    {purgeResultMessage}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Sunday Afternoon Twin-Event Engine (Pre-Salubong Enrichment + Grand Salubong) */}
      <SundayProgramCard weekend={weekend} compact />

      {/* Full Weekend Detail & Roster Revision Modal */}
      <WeekendDetailModal
        weekendId={weekendEditorOpen ? weekend.id : null}
        canEdit={canEdit}
        initialEditMode={weekendEditorInitialEdit}
        onClose={() => setWeekendEditorOpen(false)}
      />

      {/* Confidential Weekend Financial Report Modal (Admin & Finance Couple) */}
      <WeekendFinancialReportModal
        open={financialModalOpen}
        onClose={() => setFinancialModalOpen(false)}
        weekend={weekend}
        initialMode={financialPerms.canAuditFinance ? 'audit' : 'admin'}
      />
    </div>
  );
}
