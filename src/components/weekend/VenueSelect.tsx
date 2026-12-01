'use client';

import { WWME_DOP_VENUES, type WeekendVenueOption } from '@/lib/venues';
import type { WeekendMode } from '@/types/communio';

interface VenueSelectProps {
  value: string;
  mode?: WeekendMode;
  onSelectVenue: (venue: WeekendVenueOption | null) => void;
  className?: string;
}

export function VenueSelect({
  value,
  mode,
  onSelectVenue,
  className = '',
}: VenueSelectProps) {
  const matched = WWME_DOP_VENUES.find(
    (v) => v.name.toLowerCase() === value.trim().toLowerCase()
  );
  const selectValue = matched ? matched.id : '__custom__';

  const retreatHouses = WWME_DOP_VENUES.filter(
    (v) => v.category === 'Retreat House (Live-In)'
  );
  const parishHalls = WWME_DOP_VENUES.filter(
    (v) => v.category === 'Parish Hall (Live-Out / 3RE)'
  );

  const recommendedIds = new Set(
    mode
      ? WWME_DOP_VENUES.filter((v) => v.supportedModes.includes(mode)).map((v) => v.id)
      : []
  );

  return (
    <select
      aria-label="Select Weekend Venue"
      value={selectValue}
      onChange={(e) => {
        const id = e.target.value;
        if (id === '__custom__') {
          onSelectVenue(null);
          return;
        }
        const found = WWME_DOP_VENUES.find((v) => v.id === id) ?? null;
        onSelectVenue(found);
      }}
      className={`w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none ${className}`}
    >
      <optgroup label="🏡 Retreat Houses (Live-In)">
        {retreatHouses.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} — {v.cityProvince}
            {recommendedIds.has(v.id) ? ' ★' : ''}
          </option>
        ))}
      </optgroup>
      <optgroup label="⛪ Parish Halls (Live-Out / 3RE)">
        {parishHalls.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} — {v.cityProvince}
            {recommendedIds.has(v.id) ? ' ★' : ''}
          </option>
        ))}
      </optgroup>
      <option value="__custom__">✏️ Other / Custom Venue (enter manually below)</option>
    </select>
  );
}
