import {
  MAX_PRICE_OBSERVATIONS,
  type LiveInventory,
  type MarketPoint,
} from '../src/app/scout/inventory-feed';
import type { Listing } from '../src/app/scout/listing';
import { askingPrice, groupOffers, median } from '../src/app/scout/market-prices';
import { fetchInventory } from './auto-dev';

const RETENTION_DAYS = 90;

interface CacheRow {
  captured_at: string;
  limited: number;
  listings: string;
}

interface MarketRow {
  day: string;
  new_median: number | null;
  new_count: number;
  used_median: number | null;
  used_count: number;
}

export const EMPTY_INVENTORY: LiveInventory = {
  capturedAt: null,
  limited: false,
  listings: [],
  market: { new: [], used: [] },
};

export async function refreshInventory(
  db: D1Database,
  key: string,
  scheduledTime: number,
  request: typeof fetch = fetch,
): Promise<void> {
  const day = new Date(scheduledTime).toISOString().slice(0, 10);
  if (day !== new Date().toISOString().slice(0, 10)) return;

  // An attempted day remains claimed even if Auto.dev times out or rejects a request.
  const claim = await db
    .prepare('INSERT OR IGNORE INTO refresh_attempt (day) VALUES (?)')
    .bind(day)
    .run();
  if (claim.meta.changes !== 1) return;

  const results = await fetchInventory(key, day, request);
  const existing = await db
    .prepare('SELECT listings FROM inventory_cache WHERE id = 1')
    .first<string>('listings');
  const previous = new Map<string, Listing>(
    (existing ? (JSON.parse(existing) as Listing[]) : []).map((listing) => [listing.id, listing]),
  );
  const listings = results.listings.map((listing) => {
    const prior = previous.get(listing.id);
    if (!prior) return listing;
    const history =
      askingPrice(prior) === askingPrice(listing)
        ? prior.history
        : [...prior.history.slice(-(MAX_PRICE_OBSERVATIONS - 1)), ...listing.history];
    return { ...listing, listedOn: prior.listedOn, history };
  });
  const cheapestOffers = groupOffers(listings).map(([offer]) => offer);
  const newPrices = cheapestOffers.filter((item) => item.condition === 'new').map(askingPrice);
  const usedPrices = cheapestOffers.filter((item) => item.condition === 'used').map(askingPrice);
  const writes = [
    db
      .prepare(
        `
    INSERT INTO inventory_cache (id, day, captured_at, limited, listings) VALUES (1, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      day = excluded.day, captured_at = excluded.captured_at, limited = excluded.limited, listings = excluded.listings
    WHERE excluded.day > inventory_cache.day
  `,
      )
      .bind(day, new Date().toISOString(), Number(results.limited), JSON.stringify(listings)),
  ];

  // A capped search is useful for browsing but can skew the market median.
  if (!results.limited) {
    writes.push(
      db
        .prepare(
          `
      INSERT INTO market_snapshot (day, new_median, new_count, used_median, used_count) VALUES (?, ?, ?, ?, ?)
    `,
        )
        .bind(day, median(newPrices), newPrices.length, median(usedPrices), usedPrices.length),
    );
  }
  writes.push(
    db
      .prepare('DELETE FROM refresh_attempt WHERE day < date(?, ?)')
      .bind(day, `-${RETENTION_DAYS} days`),
    db
      .prepare('DELETE FROM market_snapshot WHERE day < date(?, ?)')
      .bind(day, `-${RETENTION_DAYS} days`),
  );
  await db.batch(writes);
}

export async function readInventory(db: D1Database): Promise<LiveInventory> {
  const [latest, trends] = await db.batch<CacheRow | MarketRow>([
    db.prepare('SELECT captured_at, limited, listings FROM inventory_cache WHERE id = 1'),
    db.prepare('SELECT * FROM market_snapshot ORDER BY day ASC'),
  ]);
  const cache = latest.results[0] as CacheRow | undefined;
  if (!cache) return EMPTY_INVENTORY;

  const market: { new: MarketPoint[]; used: MarketPoint[] } = { new: [], used: [] };
  for (const row of trends.results as MarketRow[]) {
    if (row.new_median !== null) {
      market.new.push({ date: row.day, amount: row.new_median, count: row.new_count });
    }
    if (row.used_median !== null) {
      market.used.push({ date: row.day, amount: row.used_median, count: row.used_count });
    }
  }
  return {
    capturedAt: cache.captured_at,
    limited: Boolean(cache.limited),
    listings: JSON.parse(cache.listings) as Listing[],
    market,
  };
}
