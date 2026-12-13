'use client';

import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { DOP_PARISHES } from '@/lib/parishes';

const OTHER_SENTINEL = '__other__';

interface ParishSelectProps {
  value: string;
  onChange: (parish: string) => void;
  className?: string;
}

export function ParishSelect({ value, onChange, className }: ParishSelectProps) {
  const [customParishes, setCustomParishes] = useState<string[]>([]);
  const [isOtherOpen, setIsOtherOpen] = useState<boolean>(false);
  const [customInput, setCustomInput] = useState<string>('');
  const [justSubmitted, setJustSubmitted] = useState<string | null>(null);

  const allOptions = Array.from(
    new Set([
      ...DOP_PARISHES,
      ...customParishes,
      ...(value && !DOP_PARISHES.includes(value) ? [value] : []),
    ])
  );

  const handleSelectChange = (selected: string) => {
    if (selected === OTHER_SENTINEL) {
      setIsOtherOpen(true);
      setJustSubmitted(null);
      return;
    }
    setIsOtherOpen(false);
    setJustSubmitted(null);
    onChange(selected);
  };

  const handleSubmitCustomParish = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (!allOptions.includes(trimmed)) {
      setCustomParishes((prev) => [...prev, trimmed]);
    }
    onChange(trimmed);
    setCustomInput('');
    setIsOtherOpen(false);
    setJustSubmitted(trimmed);
    setTimeout(() => setJustSubmitted(null), 3000);
  };

  return (
    <div className="space-y-2">
      <Select
        value={isOtherOpen ? OTHER_SENTINEL : value}
        onChange={(e) => handleSelectChange(e.target.value)}
        className={className}
      >
        {allOptions.map((parish) => (
          <option key={parish} value={parish}>
            {parish}
          </option>
        ))}
        <option value={OTHER_SENTINEL}>Other (Type parish name...)</option>
      </Select>

      {isOtherOpen && (
        <div className="rounded-xl border border-[#F0B323]/60 bg-[#F0B323]/10 p-3 space-y-2">
          <p className="text-xs font-semibold text-[#53565A]">
            Type your Home Parish and click Submit:
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmitCustomParish();
                }
              }}
              placeholder="e.g., San Isidro Labrador Parish, Parañaque"
              autoFocus={
                typeof window !== 'undefined' &&
                window.matchMedia('(pointer: fine)').matches
              }
            />
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={handleSubmitCustomParish}
              disabled={!customInput.trim()}
              className="shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
              Submit Parish
            </Button>
          </div>
        </div>
      )}

      {justSubmitted && (
        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          Selected custom parish: <strong>{justSubmitted}</strong>
        </p>
      )}
    </div>
  );
}
