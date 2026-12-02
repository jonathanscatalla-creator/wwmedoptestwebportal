'use client';

import { useState } from 'react';

export const COUNTRY_CODES = [
  { code: '+63', label: '🇵🇭 +63 (PH)' },
  { code: '+1', label: '🇺🇸 +1 (US/CA)' },
  { code: '+65', label: '🇸🇬 +65 (SG)' },
  { code: '+61', label: '🇦🇺 +61 (AU)' },
  { code: '+44', label: '🇬🇧 +44 (UK)' },
  { code: '+971', label: '🇦🇪 +971 (UAE)' },
  { code: '+966', label: '🇸🇦 +966 (SA)' },
  { code: '+974', label: '🇶🇦 +974 (QA)' },
  { code: '+81', label: '🇯🇵 +81 (JP)' },
  { code: '+852', label: '🇭🇰 +852 (HK)' },
  { code: '+60', label: '🇲🇾 +60 (MY)' },
  { code: '+82', label: '🇰🇷 +82 (KR)' },
  { code: '+39', label: '🇮🇹 +39 (IT)' },
  { code: '+64', label: '🇳🇿 +64 (NZ)' },
  { code: '+49', label: '🇩🇪 +49 (DE)' },
  { code: '+33', label: '🇫🇷 +33 (FR)' },
  { code: '+34', label: '🇪🇸 +34 (ES)' },
] as const;

const KNOWN_CODES_DESC = [...COUNTRY_CODES]
  .map((c) => c.code)
  .sort((a, b) => b.length - a.length);

function parsePhoneValue(raw: string): { code: string; local: string; isCustom: boolean } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { code: '+63', local: '', isCustom: false };
  }
  if (trimmed.startsWith('+')) {
    const spaceIdx = trimmed.indexOf(' ');
    if (spaceIdx > 1) {
      const prefix = trimmed.slice(0, spaceIdx);
      const rest = trimmed.slice(spaceIdx + 1).trim();
      const known = KNOWN_CODES_DESC.includes(prefix as (typeof COUNTRY_CODES)[number]['code']);
      return { code: prefix, local: rest, isCustom: !known };
    }
    for (const c of KNOWN_CODES_DESC) {
      if (trimmed.startsWith(c)) {
        return { code: c, local: trimmed.slice(c.length).trim(), isCustom: false };
      }
    }
    const m = trimmed.match(/^(\+\d{1,4})(.*)$/);
    if (m) {
      return { code: m[1], local: m[2].trim(), isCustom: true };
    }
  }
  return { code: '+63', local: trimmed, isCustom: false };
}

interface PhoneInputWithCountryCodeProps {
  value: string;
  onChange: (fullPhone: string) => void;
  placeholder?: string;
  required?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function PhoneInputWithCountryCode({
  value,
  onChange,
  placeholder = 'Mobile / cellphone number',
  required = false,
  ariaLabel = 'Cellphone number',
  className = '',
}: PhoneInputWithCountryCodeProps) {
  const parsed = parsePhoneValue(value);
  const [selectedCode, setSelectedCode] = useState<string>(parsed.code);
  const [customMode, setCustomMode] = useState<boolean>(parsed.isCustom);
  const [customCode, setCustomCode] = useState<string>(parsed.isCustom ? parsed.code : '+');

  const activeCode = customMode ? customCode : selectedCode;
  const displayLocal = parsed.local;

  const emitCombined = (code: string, local: string) => {
    const cleanLocal = local.trim();
    if (!cleanLocal) {
      onChange('');
      return;
    }
    const cleanCode = code.trim().startsWith('+') ? code.trim() : `+${code.trim()}`;
    onChange(`${cleanCode} ${cleanLocal}`);
  };

  return (
    <div className={`flex min-w-0 items-center gap-1.5 ${className}`}>
      <select
        aria-label={`${ariaLabel} country code`}
        value={customMode ? '__other__' : selectedCode}
        onChange={(e) => {
          const next = e.target.value;
          if (next === '__other__') {
            setCustomMode(true);
            const fallback = customCode.length > 1 ? customCode : '+';
            setCustomCode(fallback);
            if (displayLocal) emitCombined(fallback, displayLocal);
          } else {
            setCustomMode(false);
            setSelectedCode(next);
            if (displayLocal) emitCombined(next, displayLocal);
          }
        }}
        className="min-h-[42px] max-w-[116px] sm:max-w-none shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none"
      >
        {COUNTRY_CODES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
        <option value="__other__">🌐 Other (+...)</option>
      </select>

      {customMode && (
        <input
          type="text"
          aria-label="Custom country code"
          value={customCode}
          onChange={(e) => {
            const cleaned = '+' + e.target.value.replace(/[^\d]/g, '').slice(0, 4);
            setCustomCode(cleaned);
            if (displayLocal) emitCombined(cleaned, displayLocal);
          }}
          placeholder="+1"
          className="min-h-[42px] w-16 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none"
        />
      )}

      <input
        type="tel"
        aria-label={ariaLabel}
        required={required}
        value={displayLocal}
        onChange={(e) => emitCombined(activeCode, e.target.value)}
        placeholder={placeholder}
        className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
      />
    </div>
  );
}
