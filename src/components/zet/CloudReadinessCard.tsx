'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { usePermissions } from '@/hooks/usePermissions';

interface HealthStatusPayload {
  status?: string;
  mode?: string;
  backend?: string;
  services?: {
    cloud_sync?: string;
    zet_roster_gate?: string;
    password_hashing?: string;
    resend_email?: string;
  };
}

export function CloudReadinessCard() {
  const { isZET } = usePermissions();
  const [health, setHealth] = useState<HealthStatusPayload | null>(null);
  const [checking, setChecking] = useState(false);

  const checkHealth = async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as HealthStatusPayload;
        setHealth(data);
      }
    } catch {
      // Offline or transient error
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!isZET) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as HealthStatusPayload;
          setHealth(data);
        }
      } catch {
        // Offline or transient error
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isZET]);

  if (!isZET) return null;

  const cloudConnected = health?.services?.cloud_sync === 'connected';
  const emailConnected = health?.services?.resend_email === 'configured';

  return (
    <Card accentStrip="teal">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cloud className="h-5 w-5 text-[#00A3AD]" />
              Portal Live Sync &amp; Security Status
            </CardTitle>
            <CardDescription>
              Real-world readiness overview for your ZET &amp; Board operations across all phones, tablets, and laptops.
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={checkHealth}
            disabled={checking}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking...' : 'Check Connection'}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
        {/* 1. Security, Password Encryption & Roster Gate */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/55 p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-heading font-semibold text-emerald-950">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Security &amp; Roster Gate
            </span>
            <EntityTagButton
              variant="emerald"
              target={{
                kind: 'info',
                category: 'security gate',
                title: 'Security & Roster Gate Active',
                summary:
                  'Passwords are encrypted, ZET Coordinator Couple & ZET Priest accounts stay protected, and unlisted visitors cannot enter.',
              }}
            >
              Active
            </EntityTagButton>
          </div>
          <p className="text-[11px] leading-relaxed text-emerald-900">
            Passwords are encrypted, your ZET accounts (ZET Coordinator Couple &amp; ZET Priest) stay protected, and unlisted or unapproved visitors cannot enter.
          </p>
        </div>

        {/* 2. Shared Cloud Database */}
        <div
          className={`rounded-xl border p-4 space-y-1.5 ${
            cloudConnected
              ? 'border-emerald-200 bg-emerald-50/55 text-emerald-950'
              : 'border-[#F0B323]/60 bg-[#FFFDF4] text-[#7A5800]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-heading font-semibold">
              <Cloud
                className={`h-4 w-4 ${
                  cloudConnected ? 'text-emerald-600' : 'text-[#F68D2E]'
                }`}
              />
              Shared Cloud Sync
            </span>
            <EntityTagButton
              variant={cloudConnected ? 'emerald' : 'amber'}
              target={{
                kind: 'info',
                category: 'cloud sync status',
                title: cloudConnected ? 'Shared Cloud Sync Connected' : 'Cloud Sync Setup Guide',
                summary: cloudConnected
                  ? 'Portal state is syncing across all ZET, Pillar, and member devices.'
                  : 'Connect Supabase or Upstash Storage in Vercel and redeploy once to enable cross-device real-time sync.',
              }}
            >
              {cloudConnected ? 'Connected' : '1-Click Setup'}
            </EntityTagButton>
          </div>

          {cloudConnected ? (
            <p className="text-[11px] leading-relaxed text-emerald-900">
              <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
              Connected and syncing in real time across all ZET, Pillar, and member devices!
            </p>
          ) : (
            <div className="space-y-1 text-[11px] leading-relaxed">
              <p className="font-semibold">
                One quick click in Vercel makes changes sync across everyone&apos;s phones &amp; laptops:
              </p>
              <ol className="list-decimal pl-4 space-y-0.5">
                <li>Open your project on <strong>vercel.com</strong> and click <strong>Storage</strong> at the top.</li>
                <li>Click <strong>Create Database</strong> → pick <strong>Supabase</strong> (or <strong>Upstash</strong>) → click <strong>Connect</strong>.</li>
                <li>In Vercel <strong>Deployments</strong>, click <strong>Redeploy</strong> once — no code or SQL needed!</li>
              </ol>
            </div>
          )}
        </div>

        {/* 3. Email & In-App Alerts */}
        <div
          className={`rounded-xl border p-4 space-y-1.5 ${
            emailConnected
              ? 'border-emerald-200 bg-emerald-50/55 text-emerald-950'
              : 'border-slate-200 bg-[#FAFAF8] text-[#53565A]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-heading font-semibold">
              <Mail
                className={`h-4 w-4 ${
                  emailConnected ? 'text-emerald-600' : 'text-[#00A3AD]'
                }`}
              />
              In-App &amp; Email Alerts
            </span>
            <EntityTagButton
              variant={emailConnected ? 'emerald' : 'teal'}
              target={{
                kind: 'info',
                category: 'notification transport',
                title: emailConnected ? 'In-App & Email Alerts Active' : 'In-App Notifications Ready',
                summary: emailConnected
                  ? 'Both in-app notification bells and Resend email delivery are active.'
                  : 'In-app notification bells are active now. Optionally configure Resend for automated inbox emails.',
              }}
            >
              {emailConnected ? 'All Active' : 'In-App Ready'}
            </EntityTagButton>
          </div>
          <p className="text-[11px] leading-relaxed opacity-90">
            {emailConnected
              ? 'Both in-app notification bells and real email delivery (via Resend) are active for Weekend registrations, roster claims, and Board invitations.'
              : 'In-app notification bells are active right now. Optional: connect "Resend" under Vercel Integrations if you also want automatic emails sent to inboxes.'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
