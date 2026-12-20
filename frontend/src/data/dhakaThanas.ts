export interface DhakaThanaOption {
  name: string;
  lat: number;
  lng: number;
}

export interface DhakaZoneGroup {
  zone: string;
  thanas: DhakaThanaOption[];
}

export const DHAKA_THANA_ZONES: DhakaZoneGroup[] = [
  {
    zone: 'Uttara Zone',
    thanas: [
      { name: 'Uttara East', lat: 23.8726, lng: 90.4005 },
      { name: 'Uttara West', lat: 23.8759, lng: 90.3795 },
      { name: 'Uttarkhan', lat: 23.8775, lng: 90.4316 },
      { name: 'Dakshinkhan', lat: 23.8548, lng: 90.4222 },
      { name: 'Turag', lat: 23.8883, lng: 90.3516 },
      { name: 'Airport (Bimanbandar)', lat: 23.8433, lng: 90.4014 },
      { name: 'Khilkhet', lat: 23.8299, lng: 90.4235 },
    ],
  },
  {
    zone: 'Mirpur Zone',
    thanas: [
      { name: 'Mirpur Model', lat: 23.8041, lng: 90.3667 },
      { name: 'Pallabi', lat: 23.8261, lng: 90.3654 },
      { name: 'Rupnagar', lat: 23.8165, lng: 90.3555 },
      { name: 'Kafrul', lat: 23.7937, lng: 90.3822 },
      { name: 'Bhashantek', lat: 23.8112, lng: 90.3879 },
      { name: 'Shah Ali', lat: 23.7985, lng: 90.3489 },
      { name: 'Darus Salam', lat: 23.7819, lng: 90.3512 },
    ],
  },
  {
    zone: 'Gulshan & Badda Zone',
    thanas: [
      { name: 'Gulshan', lat: 23.7925, lng: 90.4078 },
      { name: 'Banani', lat: 23.7937, lng: 90.4066 },
      { name: 'Cantonment', lat: 23.8147, lng: 90.3991 },
      { name: 'Badda', lat: 23.7805, lng: 90.4267 },
      { name: 'Bhatara', lat: 23.7981, lng: 90.4319 },
      { name: 'Rampura', lat: 23.7615, lng: 90.4216 },
      { name: 'Hatirjheel', lat: 23.7589, lng: 90.4055 },
    ],
  },
  {
    zone: 'Tejgaon & Mohammadpur Zone',
    thanas: [
      { name: 'Tejgaon', lat: 23.7598, lng: 90.3924 },
      { name: 'Tejgaon Industrial Area', lat: 23.7663, lng: 90.4030 },
      { name: 'Sher-e-Bangla Nagar', lat: 23.7694, lng: 90.3772 },
      { name: 'Mohammadpur', lat: 23.7662, lng: 90.3589 },
      { name: 'Adabor', lat: 23.7707, lng: 90.3578 },
    ],
  },
  {
    zone: 'Dhanmondi & Ramna Zone',
    thanas: [
      { name: 'Dhanmondi', lat: 23.7461, lng: 90.3742 },
      { name: 'Kalabagan', lat: 23.7495, lng: 90.3824 },
      { name: 'New Market', lat: 23.7330, lng: 90.3840 },
      { name: 'Hazaribagh', lat: 23.7339, lng: 90.3653 },
      { name: 'Shahbagh', lat: 23.7389, lng: 90.3955 },
      { name: 'Ramna', lat: 23.7418, lng: 90.4031 },
    ],
  },
  {
    zone: 'Motijheel & Khilgaon Zone',
    thanas: [
      { name: 'Motijheel', lat: 23.7330, lng: 90.4172 },
      { name: 'Paltan', lat: 23.7362, lng: 90.4143 },
      { name: 'Shahjahanpur', lat: 23.7435, lng: 90.4214 },
      { name: 'Khilgaon', lat: 23.7518, lng: 90.4292 },
      { name: 'Sabujbagh', lat: 23.7431, lng: 90.4357 },
      { name: 'Mugda', lat: 23.7327, lng: 90.4328 },
    ],
  },
  {
    zone: 'Lalbagh & Old Dhaka Zone',
    thanas: [
      { name: 'Lalbagh', lat: 23.7197, lng: 90.3881 },
      { name: 'Chawkbazar', lat: 23.7171, lng: 90.3952 },
      { name: 'Kotwali', lat: 23.7104, lng: 90.4074 },
      { name: 'Bangshal', lat: 23.7179, lng: 90.4046 },
      { name: 'Kamrangirchar', lat: 23.7145, lng: 90.3693 },
      { name: 'Sutrapur', lat: 23.7024, lng: 90.4173 },
    ],
  },
  {
    zone: 'Wari & Jatrabari Zone',
    thanas: [
      { name: 'Wari', lat: 23.7179, lng: 90.4193 },
      { name: 'Gandaria', lat: 23.6997, lng: 90.4227 },
      { name: 'Jatrabari', lat: 23.7104, lng: 90.4354 },
      { name: 'Demra', lat: 23.7263, lng: 90.4932 },
      { name: 'Shyampur', lat: 23.6887, lng: 90.4356 },
      { name: 'Kadamtali', lat: 23.6939, lng: 90.4517 },
    ],
  },
];

export const ALL_DHAKA_THANAS: Array<DhakaThanaOption & { zone: string }> =
  DHAKA_THANA_ZONES.flatMap((group) =>
    group.thanas.map((thana) => ({
      ...thana,
      zone: group.zone,
    }))
  );

export const findDhakaThanaByName = (name?: string | null) => {
  if (!name) return undefined;
  const normalized = name.trim().toLowerCase();
  return ALL_DHAKA_THANAS.find((t) => t.name.toLowerCase() === normalized);
};

/**
 * Maps legacy 3-seed names ('Mirpur', 'Uttara') to their corresponding 50-thana entry
 * so existing accounts continue displaying a valid selected option cleanly.
 */
export const normalizeLegacyThanaName = (name?: string | null): string => {
  if (!name) return '';
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'mirpur') return 'Mirpur Model';
  if (lower === 'uttara') return 'Uttara East';
  const matched = findDhakaThanaByName(trimmed);
  return matched ? matched.name : '';
};
