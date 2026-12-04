'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Church,
  ClipboardList,
  PackageCheck,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { WeekendStagingCockpit } from '@/types/communio';

interface ParaphernaliaChecklistModalProps {
  open: boolean;
  onClose: () => void;
  cockpit: WeekendStagingCockpit;
  verifierName: string;
  canEdit: boolean;
}

export function ParaphernaliaChecklistModal({
  open,
  onClose,
  cockpit,
  verifierName,
  canEdit,
}: ParaphernaliaChecklistModalProps) {
  const toggleStagingKitItem = useCommunioStore((s) => s.toggleStagingKitItem);
  const [activeTab, setActiveTab] = useState<'paraphernalia' | 'liturgy'>('paraphernalia');

  if (!open) return null;

  const paraphernaliaItems = cockpit.kitItems.filter((i) => i.group === 'paraphernalia');
  const liturgyItems = cockpit.kitItems.filter((i) => i.group === 'liturgy');
  const activeItems = activeTab === 'paraphernalia' ? paraphernaliaItems : liturgyItems;

  const pDone = paraphernaliaItems.filter((i) => i.verified).length;
  const lDone = liturgyItems.filter((i) => i.verified).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with upper-right pinned Close button */}
        <div className="relative bg-gradient-to-r from-[#53565A] to-[#00A3AD] pl-5 pr-16 py-4 text-white shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#F0B323] flex items-center gap-1.5">
            <ClipboardList className="h-3.5 w-3.5" />
            Stage 3 Readiness — Admin &amp; Sacristy Care
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold">
            Retreat Supplies &amp; Liturgical Kit Checklist
          </h2>
          <p className="text-xs text-white/85">
            Prepare every hospitality item and Eucharistic vessel with loving care before arriving
            at the retreat house.
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Paraphernalia & Liturgical Kit Inventory"
            className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('paraphernalia')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'paraphernalia'
                ? 'bg-[#CB333B] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <PackageCheck className="h-3.5 w-3.5" />
            Physical Paraphernalia
            <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
              {pDone}/{paraphernaliaItems.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('liturgy')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'liturgy'
                ? 'bg-[#00A3AD] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Church className="h-3.5 w-3.5" />
            Liturgy Kit
            <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
              {lDone}/{liturgyItems.length}
            </span>
          </button>
        </div>

        {/* Checklist Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {activeItems.map((item) => (
            <label
              key={item.id}
              className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                canEdit ? 'cursor-pointer' : 'cursor-default'
              } ${
                item.verified
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <input
                type="checkbox"
                checked={item.verified}
                disabled={!canEdit}
                onChange={() => toggleStagingKitItem(cockpit.weekendId, item.id, verifierName)}
                className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-extrabold ${
                      item.verified ? 'text-emerald-950 line-through decoration-emerald-500/60' : 'text-slate-900'
                    }`}
                  >
                    {item.label}
                  </span>
                  {item.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600">{item.detail}</p>
                {item.verified && item.verifiedBy && (
                  <p className="mt-1 text-[10px] font-semibold text-emerald-700">
                    Checked by {item.verifiedBy}
                  </p>
                )}
              </div>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 shrink-0">
          <div className="text-[11px] text-slate-600">
            Paraphernalia:{' '}
            <strong className={cockpit.paraphernaliaKitVerified ? 'text-emerald-700' : 'text-amber-700'}>
              {pDone}/{paraphernaliaItems.length}
            </strong>{' '}
            · Liturgy Kit:{' '}
            <strong className={cockpit.liturgyKitVerified ? 'text-emerald-700' : 'text-amber-700'}>
              {lDone}/{liturgyItems.length}
            </strong>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#53565A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
