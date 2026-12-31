export interface AuctionSet {
  id: string;
  name: string;
  category: string;
  sort_order: number;
  created_at: string;
}

export interface PlayerStats {
  matches: number | null;
  runs: number | null;
  strike_rate: number | null;
  average: number | null;
  wickets: number | null;
  economy: number | null;
  best_bowling: string | null;
}

export type StatsFormat = 'IPL' | 'T20';

export const STATS_FORMAT_OPTIONS: StatsFormat[] = ['IPL', 'T20'];

export const CRICKET_COUNTRIES = [
  'India',
  'Australia',
  'England',
  'South Africa',
  'New Zealand',
  'West Indies',
  'Sri Lanka',
  'Afghanistan',
  'Bangladesh',
  'Pakistan',
  'Ireland',
  'Zimbabwe',
  'Netherlands',
  'Scotland',
  'USA',
  'Nepal',
  'UAE',
  'Namibia',
  'Oman',
  'Singapore',
] as const;

export interface Player extends PlayerStats {
  id: string;
  name: string;
  image_url: string | null;
  image_path: string | null;
  set_id: string | null;
  role: string | null;
  country: string | null;
  is_overseas: boolean | null;
  stats_format: StatsFormat | null;
  base_price_lakhs: number | null;
  base_price_label: string | null;
  created_at: string;
  updated_at: string;
}

export interface BasePriceOption {
  lakhs: number;
  shortLabel: string;
  label: string;
}

export const BASE_PRICE_OPTIONS: BasePriceOption[] = [
  { lakhs: 30, shortLabel: '₹30L', label: '₹30 Lakh' },
  { lakhs: 40, shortLabel: '₹40L', label: '₹40 Lakh' },
  { lakhs: 50, shortLabel: '₹50L', label: '₹50 Lakh' },
  { lakhs: 75, shortLabel: '₹75L', label: '₹75 Lakh' },
  { lakhs: 100, shortLabel: '₹1 Cr', label: '₹1 Crore' },
  { lakhs: 125, shortLabel: '₹1.25 Cr', label: '₹1.25 Crore' },
  { lakhs: 150, shortLabel: '₹1.5 Cr', label: '₹1.5 Crore' },
  { lakhs: 200, shortLabel: '₹2 Cr', label: '₹2 Crore' },
];

export const SET_CATEGORIES = [
  'Batter',
  'Bowler',
  'AR',
  'WK',
  'Marquee',
  'Uncapped',
] as const;

export const PLAYER_ROLES = [
  { value: 'Batter', short: 'BAT', color: 'sky' },
  { value: 'Bowler', short: 'BOWL', color: 'rose' },
  { value: 'All-Rounder', short: 'AR', color: 'amber' },
  { value: 'Wicketkeeper', short: 'WK', color: 'emerald' },
] as const;

export interface StatFieldMeta {
  key: keyof PlayerStats;
  code: string;
  label: string;
  placeholder: string;
  inputMode: 'numeric' | 'decimal' | 'text';
}

export const BATTING_STAT_FIELDS: StatFieldMeta[] = [
  { key: 'matches', code: 'Matches', label: 'M', placeholder: '0', inputMode: 'numeric' },
  { key: 'runs', code: 'Runs', label: 'R', placeholder: '0', inputMode: 'numeric' },
  { key: 'strike_rate', code: 'Strike Rate', label: 'SR', placeholder: '0.00', inputMode: 'decimal' },
  { key: 'average', code: 'Average', label: 'Avg', placeholder: '0.00', inputMode: 'decimal' },
];

export const BOWLING_STAT_FIELDS: StatFieldMeta[] = [
  { key: 'wickets', code: 'Wickets', label: 'Wkts', placeholder: '0', inputMode: 'numeric' },
  { key: 'economy', code: 'Economy', label: 'Econ', placeholder: '0.00', inputMode: 'decimal' },
  { key: 'best_bowling', code: 'Best', label: 'BBI', placeholder: '4/18', inputMode: 'text' },
];

export const STAT_FIELDS: StatFieldMeta[] = [...BATTING_STAT_FIELDS, ...BOWLING_STAT_FIELDS];

export interface PlayerFormState {
  name: string;
  set_id: string;
  role: string;
  country: string;
  stats_format: StatsFormat;
  base_price_lakhs: number | null;
  matches: string;
  runs: string;
  strike_rate: string;
  average: string;
  wickets: string;
  economy: string;
  best_bowling: string;
}

export const EMPTY_PLAYER_FORM: PlayerFormState = {
  name: '',
  set_id: '',
  role: '',
  country: '',
  stats_format: 'IPL',
  base_price_lakhs: null,
  matches: '',
  runs: '',
  strike_rate: '',
  average: '',
  wickets: '',
  economy: '',
  best_bowling: '',
};

export function formatBasePriceShort(lakhs: number | null): string {
  if (lakhs == null) return '—';
  const match = BASE_PRICE_OPTIONS.find((o) => o.lakhs === lakhs);
  if (match) return match.shortLabel;
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/0$/, '')} Cr`;
  }
  return `₹${lakhs}L`;
}

export function formatBasePriceLabel(lakhs: number | null): string | null {
  if (lakhs == null) return null;
  const match = BASE_PRICE_OPTIONS.find((o) => o.lakhs === lakhs);
  if (match) return match.label;
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/0$/, '')} Crore`;
  }
  return `₹${lakhs} Lakh`;
}

export function formatSetDisplay(set: AuctionSet): string {
  return set.category ? `${set.name} · ${set.category}` : set.name;
}

export function mapCategoryToRole(category: string): string {
  const c = category.trim().toLowerCase();
  if (c === 'batter' || c === 'bat' || c === 'batsman') return 'Batter';
  if (c === 'bowler' || c === 'bowl') return 'Bowler';
  if (c === 'ar' || c === 'all-rounder' || c === 'all rounder') return 'All-Rounder';
  if (c === 'wk' || c === 'wicketkeeper' || c === 'keeper') return 'Wicketkeeper';
  return '';
}

export function isCountryOverseas(country: string | null | undefined): boolean | null {
  const clean = country?.trim();
  if (!clean) return null;
  return clean.toLowerCase() !== 'india';
}

export function getCountryBadgeText(country: string | null | undefined): {
  label: string;
  isOverseas: boolean;
} | null {
  const clean = country?.trim();
  if (!clean) return null;
  if (clean.toLowerCase() === 'india') {
    return { label: 'Indian', isOverseas: false };
  }
  return { label: `${clean} · Overseas`, isOverseas: true };
}
