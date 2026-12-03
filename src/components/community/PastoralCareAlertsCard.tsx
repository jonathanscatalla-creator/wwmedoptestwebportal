'use client';

import { CheckCircle2, HeartHandshake } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';

export function PastoralCareAlertsCard({ canManage }: { canManage: boolean }) {
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const resolvePastoralCareAlert = useCommunioStore((s) => s.resolvePastoralCareAlert);

  const openAlerts = pastoralCareAlerts.filter((a) => !a.isResolved);

  return (
    <Card accentStrip="red">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <HeartHandshake className="h-5 w-5 text-[#6B21A8]" />
              Bereavement &amp; Pastoral Care Alerts (ZET Priest &amp; Community)
            </CardTitle>
            <CardDescription>
              Immediate notifications triggered when a spousal passing is reported so Mass intentions and Love Circle accompaniment can be arranged.
            </CardDescription>
          </div>
          <Badge variant={openAlerts.length > 0 ? 'crimson' : 'emerald'}>
            {openAlerts.length} Active
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {pastoralCareAlerts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
            No bereavement or pastoral care alerts at this time.
          </p>
        ) : (
          pastoralCareAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                alert.isResolved
                  ? 'border-gray-200 bg-[#FAFAF8] opacity-75'
                  : 'border-[#D8B4FE] bg-[#F3E8FF]/45'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-heading text-sm font-semibold text-[#53565A]">
                    🕊️ {alert.coupleDisplayName}
                  </p>
                  {alert.homeParish && (
                    <p className="text-[11px] text-[#53565A]/75">{alert.homeParish}</p>
                  )}
                </div>
                <span className="inline-flex items-center rounded-full border border-[#D8B4FE] bg-[#F3E8FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B21A8]">
                  {alert.isResolved ? 'Pastoral Care Arranged' : 'Mass & Care Needed'}
                </span>
              </div>
              <p className="text-[#53565A]/90 leading-relaxed">{alert.message}</p>
              {canManage && !alert.isResolved && (
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="teal"
                    onClick={() => resolvePastoralCareAlert(alert.id)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Mass Intention &amp; Care Arranged
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
