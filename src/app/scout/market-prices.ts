import { Condition, Listing, PricePoint, Snapshot } from './listing';

export interface PriceBenchmark {
  readonly amount: number;
  readonly count: number;
}

export function median(prices: readonly number[]): number | null {
  if (!prices.length) return null;
  const sorted = [...prices].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function askingPrice(listing: Listing): number {
  return listing.history[listing.history.length - 1].amount;
}

export function groupOffers(listings: readonly Listing[]): Listing[][] {
  const groups = new Map<string, Listing[]>();
  for (const listing of listings) {
    const offers = groups.get(listing.vehicleId) ?? [];
    offers.push(listing);
    groups.set(listing.vehicleId, offers);
  }
  return [...groups.values()].map((offers) =>
    offers.sort((a, b) => askingPrice(a) - askingPrice(b)),
  );
}

export function comparablePrice(
  listing: Listing,
  inventory: readonly Listing[],
): PriceBenchmark | null {
  const mileage = listing.mileage;
  const matches = inventory.filter((other) => {
    const sameConfiguration =
      other.vehicleId !== listing.vehicleId &&
      other.make === listing.make &&
      other.model === listing.model &&
      other.trim === listing.trim &&
      other.condition === listing.condition;
    if (!sameConfiguration) return false;
    if (listing.condition === 'new') return other.year === listing.year;
    return (
      Math.abs(other.year - listing.year) <= 1 &&
      mileage !== null &&
      other.mileage !== null &&
      Math.abs(other.mileage - mileage) <= 15_000
    );
  });
  const prices = groupOffers(matches).map(([offer]) => askingPrice(offer));
  const amount = median(prices);
  return amount === null ? null : { amount, count: prices.length };
}

export function marketSeries(
  snapshots: readonly Snapshot[],
  condition: Condition,
): Array<PricePoint & { count: number }> {
  return snapshots.flatMap(({ date, listings }) => {
    const prices = groupOffers(listings.filter((listing) => listing.condition === condition)).map(
      ([offer]) => askingPrice(offer),
    );
    const amount = median(prices);
    return amount === null ? [] : [{ date, amount, count: prices.length }];
  });
}

export interface ListingActivity {
  readonly listing: Listing;
  readonly date: string;
  readonly drop: number;
}

export function recentActivity(
  listings: readonly Listing[],
  from: string,
  through: string,
): ListingActivity[] {
  return groupOffers(listings)
    .flatMap(([listing]) => {
      const latest = listing.history.at(-1);
      const previous = listing.history.at(-2);
      const isNew = listing.listedOn >= from && listing.listedOn <= through;
      const drop =
        latest &&
        previous &&
        latest.date >= from &&
        latest.date <= through &&
        previous.amount > latest.amount
          ? previous.amount - latest.amount
          : 0;
      return isNew || drop ? [{ listing, date: latest?.date ?? listing.listedOn, drop }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
