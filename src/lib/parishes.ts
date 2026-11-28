export const DOP_PARISHES: string[] = [
  "St. Andrew's Cathedral, La Huerta, Parañaque",
  'Presentation of the Child Jesus Parish, BF Homes',
  'Resurrection of Our Lord Parish, BF Homes',
  'San Antonio de Padua Parish, Better Living',
  'Our Lady of Peace Parish, San Dionisio',
  'Mary Queen of Apostles Parish, San Antonio',
  'Our Lady of the Beautiful Love Parish, Merville',
  'National Shrine of Our Mother of Perpetual Help, Baclaran',
  'St. Joseph Parish (Bamboo Organ), Las Piñas',
  'Christ the King Parish, BF Homes Las Piñas',
  'Mary Immaculate Parish (Nature Church), Las Piñas',
  'Our Lady of the Abandoned Parish, Muntinlupa',
  'St. Jerome Emiliani & Sta. Susana Parish, Ayala Alabang',
  'St. James the Great Parish, Ayala Alabang',
  'Other Parish (Outside Diocese of Parañaque)',
];

export const DOP_VICARIATES: string[] = [
  'Vicariate of Sta. Rita de Cascia (Parañaque)',
  'Vicariate of San Martin de Porres (Parañaque)',
  'Vicariate of St. Joseph (Las Piñas)',
  'Vicariate of Holy Family (Las Piñas)',
  'Vicariate of Our Lady of the Abandoned (Muntinlupa)',
  'Vicariate of Sto. Niño (Muntinlupa)',
];

/**
 * Validates Philippine mobile number formats:
 * +63 9XX XXX XXXX, 639XXXXXXXXX, or 09XX XXX XXXX
 */
export function isValidPhilippineMobile(phone: string): boolean {
  const digits = phone.replace(/[\s\-()]/g, '');
  return /^(\+639|639|09)\d{9}$/.test(digits);
}
