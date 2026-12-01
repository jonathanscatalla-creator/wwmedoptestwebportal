'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertCircle, Crown, Lock, LogIn } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { getDefaultRouteForRole } from '@/lib/rbac';
import type { UserRole } from '@/types/communio';

export default function LoginPage() {
  const router = useRouter();
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const setAuthenticatedSession = useCommunioStore((s) => s.setAuthenticatedSession);
  const verifyLocalRegisteredAccount = useCommunioStore((s) => s.verifyLocalRegisteredAccount);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        isMasterZet?: boolean;
        isNewAccount?: boolean;
        role?: UserRole;
        email?: string;
        profileId?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? 'Unable to sign in. Please check your credentials.');
        return;
      }

      // If this matches a locally registered account, verify its saved password first
      const localCheck = verifyLocalRegisteredAccount(email, password);
      if (localCheck.found) {
        if (!localCheck.ok) {
          setError(localCheck.error ?? 'Incorrect password for this account.');
          return;
        }
        router.push('/');
        return;
      }

      const resolvedRole: UserRole = data.role ?? 'zet_couple';
      setAuthenticatedSession({
        email: data.email ?? email.trim().toLowerCase(),
        role: resolvedRole,
        profileId: data.profileId ?? 'cp-master-zet',
      });

      router.push(getDefaultRouteForRole(resolvedRole));
    } catch {
      setError('Unable to reach authentication service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm text-center">
        <WwmeWatermark className="absolute -right-8 -top-8 h-40 w-40" />
        <img
          src="/logos/WWME_Horizontal_Logo_RGB_1.png"
          alt="Worldwide Marriage Encounter"
          className="mx-auto h-11 w-auto object-contain"
        />
        <div className="mt-3 flex justify-center">
          <Badge variant="yellow">
            <Crown className="h-3 w-3 text-[#CB333B]" />
            Diocese of Parañaque Portal Sign-In
          </Badge>
        </div>
        <h1 className="mt-2 font-heading text-xl font-semibold text-[#53565A]">
          Welcome to WWME DOP
        </h1>
        <p className="mt-1 text-xs text-[#53565A]/75">
          Sign in with your email and password to access the WWME Philippines Web Portal.
        </p>
      </div>

      <Card accentStrip="red">
        <CardHeader>
          <CardTitle>Portal Sign In</CardTitle>
          <CardDescription>
            Enter your email address and password to continue directly to the portal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">Email Address (Username)</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">Password</label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <Button type="submit" variant="primary" disabled={submitting} className="w-full">
              <LogIn className="h-4 w-4" />
              {submitting ? 'Verifying...' : 'Continue'}
            </Button>
          </form>

          <p className="mt-3 text-center text-[11px] text-[#53565A]/75">
            By signing in, you agree to our{' '}
            <button
              type="button"
              onClick={openPrivacyModal}
              className="cursor-pointer font-semibold text-[#CB333B] underline underline-offset-2 hover:text-[#a82830]"
            >
              Privacy Notice
            </button>{' '}
            •{' '}
            <a
              href="https://privacy.gov.ph/data-privacy-act/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#007a82] underline underline-offset-2 hover:text-[#CB333B]"
            >
              RA 10173 (Data Privacy Act) ↗
            </a>
            .
          </p>

          <div className="mt-4 space-y-3 border-t border-gray-100 pt-4 text-xs">
            <Link
              href="/apply"
              className="flex w-full items-center justify-center rounded-full border border-[#CB333B]/35 bg-[#CB333B]/[0.05] px-4 py-2.5 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
            >
              Interested in attending a Weekend? Book Your Weekend (No Login Needed) →
            </Link>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href="/register" className="font-semibold text-[#53565A] hover:text-[#CB333B] hover:underline">
                New Couple / Clergy? Register →
              </Link>
              <Link href="/claim" className="inline-flex items-center gap-1 font-medium text-[#00A3AD] hover:underline">
                <Lock className="h-3 w-3" />
                Claim Pre-Registered Entry
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
