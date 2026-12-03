'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { PrayerVigilAndOfferingCard } from '@/components/weekend/PrayerVigilAndOfferingCard';
import { usePermissions } from '@/hooks/usePermissions';

export default function WeekendPrayerVigilPage() {
  const params = useParams();
  const weekendId = typeof params?.id === 'string' ? params.id : '';
  const { canEditPillar } = usePermissions();
  const canManage = canEditPillar('pillar_weekend');

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link href="/weekend">
          <Button size="sm" variant="ghost">
            <ArrowLeft className="h-4 w-4" />
            Back to Pillar 1: The Weekend
          </Button>
        </Link>
      </div>
      <PrayerVigilAndOfferingCard weekendId={weekendId} canManage={canManage} />
    </div>
  );
}
