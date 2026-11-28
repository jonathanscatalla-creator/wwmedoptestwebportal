'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquareShare,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  Badge,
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
import { useCommunioStore } from '@/store/useCommunioStore';
import { cn, formatPHP } from '@/lib/utils';

export default function MessengerBridgePage() {
  const templates = useCommunioStore((s) => s.messengerTemplates);
  const candidates = useCommunioStore((s) => s.candidates);

  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0]?.id ?? 'tpl-welcome');
  const [customBody, setCustomBody] = useState(templates[0]?.body ?? '');
  const [vars, setVars] = useState({
    nickname_husband: 'Caloy',
    nickname_wife: 'Issa',
    event_date: 'December 4–6, 2026',
    venue: 'Villa Silvina Retreat House, Tagaytay',
    amount: '₱12,000.00',
    parish: "St. Andrew's Cathedral, Parañaque",
  });

  const [copied, setCopied] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) ?? templates[0];

  const renderedMessage = useMemo(() => {
    return customBody
      .replaceAll('{{nickname_husband}}', vars.nickname_husband)
      .replaceAll('{{nickname_wife}}', vars.nickname_wife)
      .replaceAll('{{event_date}}', vars.event_date)
      .replaceAll('{{venue}}', vars.venue)
      .replaceAll('{{amount}}', vars.amount)
      .replaceAll('{{parish}}', vars.parish);
  }, [customBody, vars]);

  function handleSelectTemplate(id: string) {
    setSelectedTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    if (tpl) setCustomBody(tpl.body);
    setDispatchStatus(null);
  }

  function handleQuickFillFromCandidate(candidateId: string) {
    const c = candidates.find((item) => item.id === candidateId);
    if (!c) return;
    setVars((v) => ({
      ...v,
      nickname_husband: c.husbandNickname,
      nickname_wife: c.wifeNickname,
      parish: c.homeParish,
      amount: formatPHP(c.amountPaid || 12000),
    }));
  }

  async function handleCopyClipboard() {
    try {
      await navigator.clipboard.writeText(renderedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function handleDispatchWebhook() {
    setDispatching(true);
    setDispatchStatus(null);
    try {
      const res = await fetch('/api/messenger/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: `${vars.nickname_husband} & ${vars.nickname_wife}`,
          category: selectedTemplate?.category,
          message: renderedMessage,
        }),
      });
      const data = await res.json();
      if (data.dispatched) {
        setDispatchStatus(
          data.mode === 'meta_graph_live'
            ? '✓ Dispatched directly via Meta Graph API Messenger Webhook.'
            : '✓ Broadcast formatted & queued via Messenger Bridge (Clipboard + Sandbox Webhook).'
        );
      }
    } finally {
      setDispatching(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wide text-[#CB333B] lowercase">
          module 5 • communications bridge
        </p>
        <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
          facebook messenger community messages & templates
        </h1>
        <p className="text-sm font-light text-[#53565A]/85 sm:font-normal">
          Curated, warm WWME messages with live variable replacement, emojis, one-click clipboard copy, and direct Messenger send
        </p>
      </div>

      {/* Template Selector Pills */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {templates.map((tpl) => {
          const active = tpl.id === selectedTemplateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleSelectTemplate(tpl.id)}
              className={cn(
                'flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all',
                active
                  ? 'border-[#CB333B] bg-[#CB333B] text-white shadow-sm'
                  : 'border-gray-100 bg-white text-[#53565A] shadow-2xs hover:border-[#CB333B]/40 hover:bg-[#FAFAF8]'
              )}
            >
              <Badge variant={active ? 'yellow' : 'slate'}>{tpl.category}</Badge>
              <p className="mt-2 font-heading text-sm font-semibold">{tpl.name}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Variables & Template Editor */}
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F0B323]" />
              Variable Interpolation & Quick-Fill
            </CardTitle>
            <CardDescription>
              Auto-populate from live candidate records or customize placeholders below
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Quick-Fill from Candidate */}
            <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5">
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase text-[#53565A]/75">
                <UserCheck className="h-3.5 w-3.5 text-[#CB333B]" />
                Quick-Fill from Active Weekend Candidate
              </label>
              <Select
                defaultValue=""
                onChange={(e) => handleQuickFillFromCandidate(e.target.value)}
              >
                <option value="">Select candidate couple...</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.husbandNickname} & {c.wifeNickname} ({c.homeParish})
                  </option>
                ))}
              </Select>
            </div>

            {/* Generic Variables */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  <code>{'{{nickname_husband}}'}</code>
                </label>
                <Input
                  value={vars.nickname_husband}
                  onChange={(e) => setVars({ ...vars, nickname_husband: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  <code>{'{{nickname_wife}}'}</code>
                </label>
                <Input
                  value={vars.nickname_wife}
                  onChange={(e) => setVars({ ...vars, nickname_wife: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  <code>{'{{event_date}}'}</code>
                </label>
                <Input
                  value={vars.event_date}
                  onChange={(e) => setVars({ ...vars, event_date: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  <code>{'{{venue}}'}</code>
                </label>
                <Input
                  value={vars.venue}
                  onChange={(e) => setVars({ ...vars, venue: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  <code>{'{{parish}}'}</code>
                </label>
                <Input
                  value={vars.parish}
                  onChange={(e) => setVars({ ...vars, parish: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  <code>{'{{amount}}'}</code>
                </label>
                <Input
                  value={vars.amount}
                  onChange={(e) => setVars({ ...vars, amount: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Template Source (Markdown + Emoji)
              </label>
              <Textarea
                rows={7}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </CardContent>
        </Card>

        {/* Right: Messenger Live Preview & One-Click Dispatch */}
        <Card accentStrip="yellow" className="flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MessageSquareShare className="h-4 w-4 text-[#CB333B]" />
                Messenger Ready Preview
              </CardTitle>
              <Badge variant="red">{selectedTemplate?.category}</Badge>
            </div>
            <CardDescription>
              Formatted for instant paste into Facebook Messenger group chats or individual DMs
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <div className="rounded-2xl border border-gray-100 bg-[#FAFAF8] p-5">
              <div className="mb-3 flex items-center gap-2 border-b border-gray-200/70 pb-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#CB333B] text-xs font-bold text-[#F0B323]">
                  PH
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">WWME Philippines Web Portal</p>
                  <p className="text-[11px] text-slate-500">
                    To: {vars.nickname_husband} & {vars.nickname_wife}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-xs whitespace-pre-wrap">
                {renderedMessage}
              </div>
            </div>

            <div className="space-y-3">
              {dispatchStatus && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  {dispatchStatus}
                </div>
              )}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Button variant="gold" size="lg" onClick={handleCopyClipboard}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied for Messenger!' : 'Copy to Clipboard'}
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={dispatching}
                  onClick={handleDispatchWebhook}
                >
                  <Send className="h-4 w-4" />
                  {dispatching ? 'Sending...' : 'Send via Messenger'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
