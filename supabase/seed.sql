-- Communio DOP - WWME Diocese of Parañaque
-- Seed Data for Initial Weekend Batch 148, AO2019 12-Talk Run-Sheet, Cebu 50th Raffle & Board Meeting

insert into public.weekends (id, batch_number, theme, venue_name, venue_address, start_date, end_date, status, drive_folder_id, drive_folder_path)
values (
  '11111111-1111-1111-1111-111111111148',
  148,
  'Love One Another as I Have Loved You',
  'St. Joseph Friary / Retreat and Spirituality Center',
  'Mag-Asawang Ilat, Tagaytay City, Cavite',
  '2026-12-04',
  '2026-12-06',
  'active',
  '1DOP_WWME_B148_x9K2',
  '/DOP_WWME_Drive/Weekends/Batch_148/'
) on conflict (batch_number) do nothing;

insert into public.ticket_campaigns (id, title, price_per_ticket, rebate_percentage, is_active)
values (
  '22222222-2222-2222-2222-222222222050',
  'WWME 50th Anniversary Golden Jubilee Cebu Raffle',
  1000.00,
  0.15,
  true
) on conflict do nothing;

insert into public.board_meetings (id, title, meeting_date, venue, agenda)
values (
  '33333333-3333-3333-3333-333333333001',
  'DOP Monthly Board Meeting & Batch 148 Post-Mortem',
  '2026-12-13 14:00:00+08',
  'Dado & Cory''s Place (BF Homes, Parañaque)',
  '1. Opening Prayer & Gospel Reflection\n2. Batch 148 Weekend Operations & Love Offering Report\n3. Cebu 50th Raffle Final Remittance & 15% Rebate Allocation\n4. Batch 149 Presenting Team Confirmation'
) on conflict do nothing;
