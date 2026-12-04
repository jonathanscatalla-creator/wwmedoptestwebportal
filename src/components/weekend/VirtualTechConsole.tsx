'use client';

import { useEffect, useRef, useState } from 'react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  Bell,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Video,
  Wifi,
} from 'lucide-react';
import type { WeekendBatch } from '@/types/communio';

interface VirtualTechConsoleProps {
  weekend: WeekendBatch;
}

type DialoguePreset = {
  id: '10_10' | '75_75' | '90_90';
  label: string;
  phaseMinutes: number;
  description: string;
};

const DIALOGUE_PRESETS: DialoguePreset[] = [
  {
    id: '10_10',
    label: '10/10 Standard',
    phaseMinutes: 10,
    description: '10 min silent writing + 10 min spousal dialogue (off-camera)',
  },
  {
    id: '75_75',
    label: '75/75 Shortened',
    phaseMinutes: 75,
    description: '75 min extended writing + 75 min dialogue (curfew / online adapted)',
  },
  {
    id: '90_90',
    label: '90/90 Extended',
    phaseMinutes: 90,
    description: '90 min extended writing + 90 min dialogue (canonical)',
  },
];

function playBellChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Gentle resonant bell (two harmonic chimes)
    [528, 1056].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.18 / (idx + 1), now + idx * 0.12 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 1.9);
    });
  } catch {
    // Audio playback blocked by browser autoplay policy
  }
}

export function VirtualTechConsole({ weekend }: VirtualTechConsoleProps) {
  const [copiedKey, setCopiedKey] = useState<'url' | 'id' | 'passcode' | null>(null);

  // Off-Camera Spousal Dialogue Timer State
  const [presetId, setPresetId] = useState<DialoguePreset['id']>('10_10');
  const [phase, setPhase] = useState<'writing' | 'sharing'>('writing');
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activePreset =
    DIALOGUE_PRESETS.find((p) => p.id === presetId) ?? DIALOGUE_PRESETS[0];

  const handleSelectPreset = (nextId: DialoguePreset['id']) => {
    const p = DIALOGUE_PRESETS.find((item) => item.id === nextId) ?? DIALOGUE_PRESETS[0];
    setIsRunning(false);
    setPresetId(nextId);
    setPhase('writing');
    setSecondsLeft(p.phaseMinutes * 60);
  };

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playBellChime();
          if (phase === 'writing') {
            setPhase('sharing');
            return activePreset.phaseMinutes * 60;
          }
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, phase, activePreset.phaseMinutes]);

  const handleCopy = async (key: 'url' | 'id' | 'passcode', value?: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Left Panel: Virtual Room Credentials & Tech Host */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 via-white to-white p-5 shadow-2xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <EntityTagButton
              variant="teal"
              icon={<Video className="h-3.5 w-3.5" />}
              target={{
                kind: 'info',
                category: 'virtual weekend tech',
                title: 'Virtual Platform & Tech Console',
                subtitle: weekend.virtualMeetingUrl || 'Zoom / Google Meet Setup',
                summary:
                  'One-click credentials for the Tech Host Couple, Presenting Team, and Candidate Couples.',
                facts: [
                  { label: 'Tech Host', value: weekend.techHostCouple || 'TBA' },
                  { label: 'Meeting ID', value: weekend.virtualMeetingId || 'TBA' },
                ],
              }}
            >
              Virtual Platform &amp; Tech Console
            </EntityTagButton>
            <h3 className="mt-1.5 font-heading text-base font-semibold text-[#53565A]">
              Video Conference Credentials
            </h3>
            <p className="text-xs text-[#53565A]/75">
              1-click copy for Tech Host, Presenting Team, and Candidate Couples.
            </p>
          </div>
          {weekend.virtualMeetingUrl && (
            <a
              href={weekend.virtualMeetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-blue-700 transition-colors shrink-0"
            >
              Launch Room
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="space-y-2.5 text-xs">
          {/* Meeting URL */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-white px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-800">
                Meeting URL (Zoom / Google Meet)
              </p>
              <p className="truncate font-mono text-xs font-medium text-[#53565A] mt-0.5">
                {weekend.virtualMeetingUrl || 'Not configured yet'}
              </p>
            </div>
            <button
              type="button"
              disabled={!weekend.virtualMeetingUrl}
              onClick={() => handleCopy('url', weekend.virtualMeetingUrl)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-900 hover:bg-blue-100 disabled:opacity-40"
            >
              {copiedKey === 'url' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'url' ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* Meeting ID */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Meeting ID
                </p>
                <p className="truncate font-mono text-xs font-semibold text-[#53565A] mt-0.5">
                  {weekend.virtualMeetingId || 'TBA'}
                </p>
              </div>
              <button
                type="button"
                disabled={!weekend.virtualMeetingId}
                onClick={() => handleCopy('id', weekend.virtualMeetingId)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2 py-1 text-[11px] font-medium text-[#53565A] hover:bg-gray-100 disabled:opacity-40"
              >
                {copiedKey === 'id' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>

            {/* Passcode */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Passcode
                </p>
                <p className="truncate font-mono text-xs font-semibold text-[#53565A] mt-0.5">
                  {weekend.virtualPasscode || 'TBA'}
                </p>
              </div>
              <button
                type="button"
                disabled={!weekend.virtualPasscode}
                onClick={() => handleCopy('passcode', weekend.virtualPasscode)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2 py-1 text-[11px] font-medium text-[#53565A] hover:bg-gray-100 disabled:opacity-40"
              >
                {copiedKey === 'passcode' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70 flex items-center gap-1">
                <Wifi className="h-3 w-3 text-[#00A3AD]" />
                Designated Tech Host
              </p>
              <p className="mt-0.5 font-semibold text-[#53565A]">
                {weekend.techHostCouple || 'Pillar 1 Tech Host Couple TBA'}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                <Mail className="h-3 w-3 text-amber-700" />
                Digital Palanca Dispatch
              </p>
              <p className="mt-0.5 font-medium text-amber-950">
                Scheduled email / PDF love letters enabled
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel: Off-Camera Spousal Dialogue Timer */}
      <div className="rounded-2xl border border-[#00A3AD]/30 bg-gradient-to-br from-[#00A3AD]/[0.06] via-white to-[#F0B323]/[0.06] p-5 shadow-2xs flex flex-col justify-between space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <EntityTagButton
                variant="teal"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                target={{
                  kind: 'info',
                  category: 'conjugal boundary',
                  title: 'Sacred Conjugal Boundary • Off-Camera',
                  subtitle: activePreset.label,
                  summary:
                    'During writing and spousal dialogue phases, cameras and microphones remain strictly off-camera to preserve conjugal privacy.',
                }}
              >
                Sacred Conjugal Boundary • Off-Camera
              </EntityTagButton>
              <h3 className="mt-1.5 font-heading text-base font-semibold text-[#53565A]">
                Off-Camera Spousal Dialogue Timer
              </h3>
            </div>
            <button
              type="button"
              onClick={playBellChime}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
              title="Test audible return chime"
            >
              <Bell className="h-3 w-3" />
              Test Chime
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {DIALOGUE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  presetId === p.id
                    ? 'bg-[#00A3AD] text-white shadow-2xs'
                    : 'border border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-[#53565A]/75">{activePreset.description}</p>
        </div>

        {/* Countdown Display */}
        <div className="rounded-2xl border border-gray-200 bg-white px-4 py-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#CB333B]">
            {phase === 'writing'
              ? 'Phase 1: Silent Love Letter Writing (Cameras Off)'
              : 'Phase 2: Private Spousal Dialogue (Cameras Off)'}
          </p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-tight text-[#53565A] tabular-nums">
            {formattedTimer}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors ${
                isRunning
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-[#CB333B] hover:bg-[#a82830]'
              }`}
            >
              {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isRunning ? 'Pause Timer' : 'Start Timer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setPhase('writing');
                setSecondsLeft(activePreset.phaseMinutes * 60);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-[#FAFAF8] px-3.5 py-1.5 text-xs font-semibold text-[#53565A] hover:bg-gray-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
