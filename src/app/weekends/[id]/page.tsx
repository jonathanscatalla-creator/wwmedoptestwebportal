'use client';

import { useParams } from 'next/navigation';
import { CompletedWeekendTemplate } from '@/components/weekend/CompletedWeekendTemplate';

export default function CompletedWeekendPage() {
  const params = useParams<{ id: string }>();
  const weekendId = typeof params?.id === 'string' ? params.id : 'wknd-mar-19';

  return <CompletedWeekendTemplate weekendId={weekendId} />;
}
