'use client';

import { useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import type {
  EcclesialLevel,
  EcclesialPositionType,
  ProfileEntityType,
} from '@/types/communio';

const SAMPLE_CSV = `Name,EntityType,Level,Position,Zone,TermLabel,StartDate,EndDate,IsPioneer,IsInMemoriam,Notes
"Noy❤️Rona Tobias",couple,ZET,zet_couple,"Diocese of Parañaque","2015–2018 Mandate",2015-06-01,2018-05-31,false,false,"Strengthened parish inviting teams across Parañaque."
"Fr. Jose Reyes",clergy_religious,ZET,zet_priest,"Diocese of Parañaque","1984–1987 Pioneer Mandate",1984-06-01,1987-05-31,true,true,"Pioneer Zone Spiritual Director for Parañaque."
"Chino❤️Inca Oliva",couple,NET,net_couple,"National Secretariat (Philippines)","2012–2015 Mandate",2012-06-01,2015-05-31,false,false,"Led National Team Convention and regional zone alignment."`;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const VALID_POSITIONS = new Set<EcclesialPositionType>([
  'net_couple',
  'net_priest',
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
]);

export function HistoricalMandatesCsvImportCard({ canManage }: { canManage: boolean }) {
  const bulkImportEcclesialMandates = useCommunioStore((s) => s.bulkImportEcclesialMandates);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);

  const [csvText, setCsvText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setImportFeedback(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'WWME_DOP_Historical_Leadership_Template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRunImport = () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const startIdx = lines[0].toLowerCase().startsWith('name,') ? 1 : 0;
    const parsedRows: Array<{
      displayName: string;
      entityType: ProfileEntityType;
      level: EcclesialLevel;
      position: EcclesialPositionType;
      zoneName: string;
      termLabel: string;
      startDate: string;
      endDate?: string;
      isPioneer: boolean;
      isInMemoriam: boolean;
      historicalNotes?: string;
    }> = [];

    for (let i = startIdx; i < lines.length; i += 1) {
      const cols = parseCsvLine(lines[i]);
      const name = cols[0];
      if (!name) continue;

      const entityRaw = (cols[1] || 'couple').toLowerCase();
      const entityType: ProfileEntityType =
        entityRaw.includes('priest') || entityRaw.includes('clergy') || entityRaw.includes('religious')
          ? 'clergy_religious'
          : 'couple';

      const levelRaw = (cols[2] || 'ZET').toUpperCase();
      const level: EcclesialLevel =
        levelRaw === 'NET' ? 'NET' : levelRaw === 'PILLAR' ? 'PILLAR' : 'ZET';

      const posRaw = (cols[3] || '').toLowerCase() as EcclesialPositionType;
      const position: EcclesialPositionType = VALID_POSITIONS.has(posRaw)
        ? posRaw
        : level === 'NET'
        ? entityType === 'clergy_religious'
          ? 'net_priest'
          : 'net_couple'
        : level === 'PILLAR'
        ? 'pillar_structure'
        : entityType === 'clergy_religious'
        ? 'zet_priest'
        : 'zet_couple';

      const zoneName =
        cols[4] ||
        (level === 'NET' ? 'National Secretariat (Philippines)' : 'Diocese of Parañaque');
      const termLabel = cols[5] || 'Historical Mandate';
      const startDate = /^\d{4}-\d{2}-\d{2}$/.test(cols[6] || '')
        ? cols[6]
        : '1990-06-01';
      const endDate = /^\d{4}-\d{2}-\d{2}$/.test(cols[7] || '') ? cols[7] : undefined;
      const isPioneer = (cols[8] || '').toLowerCase() === 'true' || cols[8] === '1';
      const isInMemoriam = (cols[9] || '').toLowerCase() === 'true' || cols[9] === '1';
      const historicalNotes = cols[10] || undefined;

      parsedRows.push({
        displayName: name,
        entityType,
        level,
        position,
        zoneName,
        termLabel,
        startDate,
        endDate,
        isPioneer,
        isInMemoriam,
        historicalNotes,
      });
    }

    if (parsedRows.length === 0) {
      setImportFeedback('No valid rows found. Please check your CSV format.');
      return;
    }

    const count = bulkImportEcclesialMandates(parsedRows);
    setImportFeedback(
      `Imported ${count} historical leadership ${count === 1 ? 'mandate' : 'mandates'} into the Hall of Servants & Roster!`
    );
    setCsvText('');
  };

  return (
    <Card accentStrip="yellow">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-4.5 w-4.5 text-[#CB333B]" />
              Historical NET, ZET &amp; Pillar Leadership CSV Import
            </CardTitle>
            <CardDescription>
              Bulk-upload past secretariat rosters, pioneer couples, and priest mandates directly into the Hall of Servants ({ecclesialMandates.length} mandates archived).
            </CardDescription>
          </div>
          <Link
            href="/leadership/hall-of-servants"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B323] bg-[#F0B323]/20 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-[#F0B323]/30 transition-colors"
          >
            Open Hall of Servants
            <ArrowRight className="h-3.5 w-3.5 text-[#CB333B]" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#53565A] hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-[#00A3AD]" />
            Download CSV Template
          </button>
          <button
            type="button"
            onClick={() => {
              setCsvText(SAMPLE_CSV);
              setImportFeedback(null);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#53565A] hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-amber-600" />
            Load Sample Rows
          </button>
          {canManage && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-3 py-1.5 font-semibold text-[#007a82] hover:bg-[#00A3AD]/20">
              <Upload className="h-3.5 w-3.5" />
              Upload .CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        <textarea
          rows={4}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          disabled={!canManage}
          placeholder="Paste CSV rows: Name,EntityType,Level,Position,Zone,TermLabel,StartDate,EndDate,IsPioneer,IsInMemoriam,Notes"
          className="w-full rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 font-mono text-[11px] focus:border-[#00A3AD] focus:bg-white focus:outline-none disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          {importFeedback ? (
            <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {importFeedback}
            </p>
          ) : (
            <p className="text-[11px] text-slate-500">
              Missing member profiles are automatically created as historical archive records.
            </p>
          )}
          {canManage && (
            <button
              type="button"
              onClick={handleRunImport}
              disabled={!csvText.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] disabled:opacity-50 px-4 py-2 font-semibold text-white shadow-xs transition-colors"
            >
              <Upload className="h-3.5 w-3.5 text-[#F0B323]" />
              Import Historical Mandates
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
