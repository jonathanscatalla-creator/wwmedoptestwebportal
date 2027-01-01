'use client';

import { useEffect } from 'react';
import { HeartHandshake, ShieldCheck, X } from 'lucide-react';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';

export function PrivacyNoticeModal() {
  const isOpen = usePrivacyModal((s) => s.isOpen);
  const closePrivacyModal = usePrivacyModal((s) => s.closePrivacyModal);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePrivacyModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closePrivacyModal]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-sm"
      onClick={closePrivacyModal}
    >
      <div
        className="relative w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-100 max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-notice-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Slide-Up Handle Bar */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-gray-300" />
        </div>

        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 px-5 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 bg-gray-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
              alt="WWME Philippines Logo"
              className="h-9 w-auto object-contain shrink-0 hidden xs:block sm:block"
            />
            <div className="w-9 h-9 rounded-full bg-[#CB333B]/10 flex items-center justify-center text-[#CB333B] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="privacy-notice-title"
                className="font-heading text-base sm:text-xl font-bold text-[#53565A] truncate"
              >
                WWME DOP Privacy Notice
              </h2>
              <p className="text-[11px] sm:text-xs text-gray-500 truncate">
                Worldwide Marriage Encounter (WWME) Philippines – Diocese of Parañaque Chapter
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closePrivacyModal}
            className="p-2 text-gray-400 hover:text-[#CB333B] rounded-full hover:bg-gray-100 transition-colors shrink-0 cursor-pointer"
            aria-label="Close Privacy Notice modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-5 sm:px-6 py-5 overflow-y-auto overscroll-contain text-xs sm:text-sm text-[#53565A]/90 space-y-4 leading-relaxed">
          <p>
            This web portal collects only the minimal personal and pastoral information you
            voluntarily provide in its registration, profile setup, and community forms — including
            names, preferred nicknames, email addresses, home parish, wedding anniversary dates, and
            optional dietary or accessibility requirements.
          </p>

          {/* 1. Aggressive Data Minimization */}
          <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] p-4 space-y-1.5">
            <h3 className="font-heading font-bold text-[#007a82]">
              1. Aggressive Data Minimization (RA 10173 Sec. 11(d)–(e))
            </h3>
            <p className="text-xs sm:text-sm text-[#53565A]/90">
              We do <strong>not</strong> harvest or retain residential addresses or mobile numbers
              unless you voluntarily opt in. Temporary Weekend contact numbers and carpool pickup
              addresses submitted for an upcoming retreat are automatically purged once the Weekend
              concludes unless you explicitly choose to keep them for Love Circle updates.
            </p>
          </div>

          {/* 2. Right to Erasure */}
          <div className="rounded-xl border border-[#F0B323]/40 bg-[#F0B323]/[0.07] p-4 space-y-1.5">
            <h3 className="font-heading font-bold text-[#9A7000]">
              2. Right to Erasure (RA 10173 Sec. 16(e))
            </h3>
            <p className="text-xs sm:text-sm text-[#53565A]/90">
              Members hold full ownership over their optional contact information and can delete
              their saved phone numbers or residential address anytime with a single click from{' '}
              <code className="font-mono font-semibold text-[#53565A]">/my-profile</code>,
              immediately removing those fields from the portal database.
            </p>
          </div>

          {/* 3. The Sacred Conjugal Boundary */}
          <div className="bg-[#CB333B]/5 border border-[#CB333B]/20 rounded-xl p-4 my-3 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#F0B323]/25 flex items-center justify-center shrink-0 mt-0.5">
              <HeartHandshake className="w-4.5 h-4.5 text-[#CB333B]" />
            </div>
            <div className="text-xs sm:text-sm text-[#53565A]">
              <span className="font-heading font-bold text-[#CB333B] block mb-0.5">
                3. THE SACRED CONJUGAL BOUNDARY
              </span>
              WWME strictly upholds the privacy of spousal dialogue. Spousal 10/10 dialogue
              reflections and love letters are the exclusive, inviolable property of the couple
              and are <strong>NEVER</strong> collected, monitored, or stored by the portal.
            </div>
          </div>

          <div>
            <h3 className="font-heading font-semibold text-[#53565A] mb-1.5">
              Pastoral Purposes Only
            </h3>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[#53565A]/85">
              <li>
                Coordinate your participation, rooming, and meals during the Marriage Encounter
                Weekend;
              </li>
              <li>
                Facilitate post-weekend pastoral accompaniment, 4th-Night Reunions, and Love Circle
                fellowship;
              </li>
              <li>
                Maintain the diocesan community roster, celebrate sacramental milestones, and share
                ministry updates via email and in-app notices; and
              </li>
              <li>
                Fulfill safe-environment standards in accordance with diocesan and Asian Secretariat
                protocols.
              </li>
            </ol>
          </div>

          <div>
            <h3 className="font-heading font-semibold text-[#53565A] mb-1">
              SECURITY &amp; SHARING
            </h3>
            <p className="text-xs sm:text-sm text-[#53565A]/85">
              Your information is stored securely with role-based access control (RBAC) and isolated
              private profile storage, retained only for legitimate pastoral and community purposes,
              and is <strong>NEVER</strong> sold, rented, or used for commercial marketing.
            </p>
          </div>

          <div>
            <h3 className="font-heading font-semibold text-[#53565A] mb-1">
              DATA PRIVACY INQUIRIES
            </h3>
            <p className="text-xs sm:text-sm text-[#53565A]/85">
              For inquiries, access requests, or data privacy concerns under Republic Act No. 10173,
              you may contact our Compliance Officer for Privacy / Secretariat Pillar at:{' '}
              <a
                href="mailto:privacy.dop@wwme.ph"
                className="text-[#CB333B] underline font-semibold hover:text-[#a82830]"
              >
                privacy.dop@wwme.ph
              </a>{' '}
              (or{' '}
              <a
                href="mailto:jonathanedenwwmedop@gmail.com"
                className="text-[#CB333B] underline font-semibold hover:text-[#a82830]"
              >
                jonathanedenwwmedop@gmail.com
              </a>
              )<br />
              <span className="text-gray-500">Diocese of Parañaque, Metro Manila, Philippines</span>
            </p>
          </div>

          <p className="text-[11px] text-gray-400 italic pt-2.5 border-t border-gray-100">
            This notice is provided under the{' '}
            <a
              href="https://privacy.gov.ph/data-privacy-act/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#007a82] underline hover:text-[#CB333B]"
            >
              Data Privacy Act of 2012 (RA 10173) ↗
            </a>{' '}
            and its Implementing Rules and Regulations.
          </p>
        </div>

        {/* Footer Action Bar */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex justify-end safe-pb">
          <button
            type="button"
            onClick={closePrivacyModal}
            className="cursor-pointer bg-[#CB333B] text-white rounded-full font-medium px-6 py-2.5 text-xs sm:text-sm shadow-sm hover:bg-[#b02a32] transition-colors"
          >
            Understood / Close
          </button>
        </div>
      </div>
    </div>
  );
}
