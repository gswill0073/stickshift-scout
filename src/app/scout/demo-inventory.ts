import { Listing, PricePoint, Snapshot } from './listing';

export const DEMO_DATE = '2026-12-25';
export const MARKET_DATES = [
  '2026-12-01',
  '2026-12-05',
  '2026-12-09',
  '2026-12-13',
  '2026-12-17',
  '2026-12-21',
  DEMO_DATE,
] as const;

const louisville = {
  body: 'Sedan',
  condition: 'used',
  city: 'Louisville, KY',
  sellerType: 'dealer',
  entry: 'confirmed',
} as const;
const civic = {
  ...louisville,
  make: 'Honda',
  model: 'Civic',
  trim: 'Si',
  photo: { src: 'photos/civic-si.webp', sample: true },
} as const;
const wrx = {
  ...louisville,
  make: 'Subaru',
  model: 'WRX',
  trim: 'Premium',
  photo: { src: 'photos/wrx.webp', sample: true },
} as const;

function history(initial: number, ...changes: Array<[string, number]>): readonly PricePoint[] {
  return [
    { date: '2026-12-01', amount: initial },
    ...changes.map(([date, amount]) => ({ date, amount })),
  ];
}

export const DEMO_LISTINGS: readonly Listing[] = [
  {
    ...civic,
    id: 'civic-1-a',
    vehicleId: 'civic-1',
    year: 2024,
    seller: 'River City Auto (demo)',
    distance: 9,
    mileage: 18_240,
    listedOn: '2026-12-01',
    history: history(29_990, ['2026-12-13', 28_990], ['2026-12-24', 27_490]),
  },
  {
    ...civic,
    id: 'civic-1-b',
    vehicleId: 'civic-1',
    year: 2024,
    seller: 'Marketplace mirror (demo)',
    distance: 9,
    mileage: 18_240,
    listedOn: '2026-12-21',
    history: [{ date: '2026-12-21', amount: 28_250 }],
  },
  {
    ...wrx,
    id: 'wrx-1',
    vehicleId: 'wrx-1',
    year: 2025,
    seller: 'Bluegrass Motors (demo)',
    city: 'Lexington, KY',
    distance: 77,
    mileage: 8_420,
    listedOn: '2026-12-01',
    history: history(32_500, ['2026-12-17', 31_900], ['2026-12-23', 30_950]),
  },
  {
    ...louisville,
    id: 'gti-1',
    vehicleId: 'gti-1',
    year: 2024,
    make: 'Volkswagen',
    model: 'Golf GTI',
    trim: '380 S',
    photo: { src: 'photos/golf-gti.webp', sample: true },
    body: 'Hatchback',
    seller: 'Private seller (demo)',
    sellerType: 'private',
    city: 'Cincinnati, OH',
    distance: 101,
    mileage: 21_600,
    listedOn: '2026-12-25',
    history: [{ date: DEMO_DATE, amount: 26_800 }],
    entry: 'unknown',
  },
  {
    ...civic,
    id: 'civic-2',
    vehicleId: 'civic-2',
    year: 2024,
    seller: 'Crossroads Auto (demo)',
    city: 'Elizabethtown, KY',
    distance: 45,
    mileage: 23_410,
    listedOn: '2026-12-01',
    history: history(30_400, ['2026-12-09', 29_900], ['2026-12-17', 29_250]),
  },
  {
    ...civic,
    id: 'civic-3',
    vehicleId: 'civic-3',
    year: 2025,
    seller: 'Private seller (demo)',
    sellerType: 'private',
    city: 'Florence, KY',
    distance: 88,
    mileage: 14_350,
    listedOn: '2026-12-01',
    history: history(31_300, ['2026-12-19', 29_800]),
    entry: 'unknown',
  },
  {
    ...civic,
    id: 'civic-4',
    vehicleId: 'civic-4',
    year: 2023,
    seller: 'Oldham County Auto (demo)',
    city: 'La Grange, KY',
    distance: 24,
    mileage: 24_250,
    listedOn: '2026-12-01',
    history: history(29_400, ['2026-12-05', 28_900], ['2026-12-20', 28_450]),
  },
  {
    ...wrx,
    id: 'wrx-2',
    vehicleId: 'wrx-2',
    year: 2025,
    condition: 'new',
    mileage: 12,
    seller: 'Falls City Motors (demo)',
    distance: 13,
    listedOn: '2026-12-01',
    history: history(36_250, ['2026-12-09', 35_950], ['2026-12-21', 35_400]),
  },
  {
    ...civic,
    id: 'civic-5',
    vehicleId: 'civic-5',
    year: 2026,
    condition: 'new',
    mileage: 9,
    seller: 'Tri-State Auto (demo)',
    city: 'Cincinnati, OH',
    distance: 108,
    listedOn: '2026-12-01',
    history: history(
      34_590,
      ['2026-12-05', 34_390],
      ['2026-12-13', 33_850],
      ['2026-12-21', 33_500],
    ),
  },
  {
    ...louisville,
    id: 'elantra-1',
    vehicleId: 'elantra-1',
    year: 2026,
    condition: 'new',
    mileage: 15,
    make: 'Hyundai',
    model: 'Elantra',
    trim: 'N',
    photo: { src: 'photos/elantra-n.webp', sample: true },
    seller: 'Private seller (demo)',
    sellerType: 'private',
    city: 'Indianapolis, IN',
    distance: 115,
    listedOn: '2026-12-01',
    history: history(36_900, ['2026-12-13', 36_200], ['2026-12-21', 35_750]),
  },
];

export function demoSnapshots(listings: readonly Listing[]): Snapshot[] {
  return MARKET_DATES.map((date) => ({
    date,
    listings: listings
      .filter((listing) => listing.listedOn <= date)
      .map((listing) => ({
        ...listing,
        history: listing.history.filter((point) => point.date <= date),
      }))
      .filter((listing) => listing.history.length > 0),
  }));
}
