'use client';

import {
  WWME_DOP_VENUES,
  findWeekendVenueOption,
  type WeekendVenueOption,
} from '@/lib/venues';
import type { WeekendMode } from '@/types/communio';

interface VenueSelectProps {
  value: string;
  mode?: WeekendMode;
  disabled?: boolean;
  includeHistorical?: boolean;
  onSelectVenue: (venue: WeekendVenueOption | null) => void;
  className?: string;
}

export function VenueSelect({
  value,
  mode,
  disabled = false,
  includeHistorical = false,
  onSelectVenue,
  className = '',
}: VenueSelectProps) {
  const matched = findWeekendVenueOption(value);
  const selectableVenues = WWME_DOP_VENUES.filter(
    (v) => includeHistorical || !v.historicalOnly || v.id === matched?.id
  );
  const selectValue =
    matched && selectableVenues.some((v) => v.id === matched.id)
      ? matched.id
      : '__custom__';

  const retreatHouses = selectableVenues.filter(
    (v) => v.category === 'Retreat House (Live-In)'
  );
  const parishHalls = selectableVenues.filter(
    (v) => v.category === 'Parish Hall (Live-Out / 3RE)'
  );

  const recommendedIds = new Set(
    mode
      ? selectableVenues.filter((v) => v.supportedModes.includes(mode)).map((v) => v.id)
      : []
  );

  return (
    <select
      aria-label="Select Weekend Venue"
      disabled={disabled}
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
      className={`w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
    >
      <optgroup label="Retreat Houses (WWME DOP Weekend_Venues)">
        {retreatHouses.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} — {v.address}
            {v.isPrimaryDefault ? ' (Primary)' : recommendedIds.has(v.id) ? ' ★' : ''}
          </option>
        ))}
      </optgroup>
      <optgroup label="Parish Halls (Live-Out / 3RE)">
        {parishHalls.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} — {v.cityProvince}
            {recommendedIds.has(v.id) ? ' ★' : ''}
          </option>
        ))}
      </optgroup>
      <option value="__custom__">Other / Custom Venue (enter manually)</option>
    </select>
  );
}
