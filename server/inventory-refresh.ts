import {
  MAX_PRICE_OBSERVATIONS,
  type LiveInventory,
  type MarketPoint,
} from '../src/app/scout/inventory-feed';
import { askingPrice, groupOffers, median } from '../src/app/scout/market-prices';

import { fetchInventory } from './auto-dev';

const RETENTION_DAYS = 90;
const DAY_MS = 86_400_000;

export interface CachedInventory {
  readonly inventory: LiveInventory;
  readonly etag: string;
}

export interface InventoryStorage {
  claim(day: string): Promise<boolean>;
  read(fresh?: boolean): Promise<CachedInventory | null>;
  publish(inventory: LiveInventory, etag: string | undefined): Promise<void>;
}

export const EMPTY_INVENTORY: LiveInventory = {
  capturedAt: null,
  limited: false,
  listings: [],
  market: { new: [], used: [] },
};

function appendMarketPoint(
  points: readonly MarketPoint[],
  prices: readonly number[],
  day: string,
  cutoff: string,
): MarketPoint[] {
  const retained = points.filter((point) => point.date >= cutoff);
  const amount = median(prices);
  return amount === null ? retained : [...retained, { date: day, amount, count: prices.length }];
}

export async function refreshInventory(
  storage: InventoryStorage,
  key: string,
  scheduledAt: Date,
  request: typeof fetch = fetch,
): Promise<'published' | 'skipped'> {
  const day = scheduledAt.toISOString().slice(0, 10);
  const now = new Date();
  if (day !== now.toISOString().slice(0, 10)) return 'skipped';

  // Reserve the attempt before the first provider request. Failures leave the reservation in place.
  if (!(await storage.claim(day))) return 'skipped';
  const previous = await storage.read(true);
  if (previous?.inventory.capturedAt && previous.inventory.capturedAt.slice(0, 10) >= day) {
    return 'skipped';
  }

  const results = await fetchInventory(key, day, request);
  const earlier = previous?.inventory ?? EMPTY_INVENTORY;
  const byId = new Map(earlier.listings.map((listing) => [listing.id, listing]));
  const listings = results.listings.map((listing) => {
    const prior = byId.get(listing.id);
    if (!prior) return listing;
    const history =
      askingPrice(prior) === askingPrice(listing)
        ? prior.history
        : [...prior.history.slice(-(MAX_PRICE_OBSERVATIONS - 1)), ...listing.history];
    return { ...listing, listedOn: prior.listedOn, history };
  });

  const cheapestOffers = groupOffers(listings).map(([offer]) => offer);
  const cutoff = new Date(now.getTime() - RETENTION_DAYS * DAY_MS).toISOString().slice(0, 10);
  const points = (condition: 'new' | 'used') =>
    appendMarketPoint(
      earlier.market[condition],
      results.limited
        ? []
        : cheapestOffers.filter((item) => item.condition === condition).map(askingPrice),
      day,
      cutoff,
    );

  await storage.publish(
    {
      capturedAt: now.toISOString(),
      limited: results.limited,
      listings,
      market: { new: points('new'), used: points('used') },
    },
    previous?.etag,
  );
  return 'published';
}
