import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';

import { MAX_PRICE_OBSERVATIONS } from './inventory-feed';
import { Listing, listingUrl, localDateStamp, PricePoint, WatchedListing } from './listing';

const STORAGE_KEY = 'stickshift-scout.watchlist.v1';
export const MAX_PRICE = 1_000_000;

function isPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= MAX_PRICE;
}

function isDateStamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isPricePoint(value: unknown, upperLimit: number): value is PricePoint {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return (
    isDateStamp(point['date']) &&
    typeof point['amount'] === 'number' &&
    Number.isFinite(point['amount']) &&
    point['amount'] > 0 &&
    point['amount'] <= upperLimit
  );
}

function isStoredListing(value: unknown, live: boolean): value is Listing {
  if (!value || typeof value !== 'object') return false;
  const listing = value as Record<string, unknown>;
  const photo = listing['photo'] as Record<string, unknown> | undefined;
  const hasValidPhoto =
    photo === undefined ||
    (!!photo &&
      typeof photo['src'] === 'string' &&
      listingUrl(photo['src']) !== null &&
      photo['sample'] === false);
  const stringFields = ['id', 'vehicleId', 'make', 'model', 'trim', 'body', 'seller', 'city'];
  return (
    hasValidPhoto &&
    stringFields.every((key) => typeof listing[key] === 'string') &&
    typeof listing['year'] === 'number' &&
    Number.isInteger(listing['year']) &&
    (listing['condition'] === 'new' || listing['condition'] === 'used') &&
    (listing['sellerType'] === 'dealer' || listing['sellerType'] === 'private') &&
    (listing['entry'] === 'confirmed' || listing['entry'] === 'unknown') &&
    (listing['mileage'] === null ||
      (typeof listing['mileage'] === 'number' && Number.isFinite(listing['mileage']))) &&
    listing['distance'] === null &&
    isDateStamp(listing['listedOn']) &&
    Array.isArray(listing['history']) &&
    listing['history'].length > 0 &&
    listing['history'].every((point) => isPricePoint(point, live ? Infinity : MAX_PRICE)) &&
    (live ? isDateStamp(listing['seenOn']) : listing['seenOn'] === undefined) &&
    ((live && listing['url'] === undefined) ||
      (typeof listing['url'] === 'string' && listingUrl(listing['url']) !== null))
  );
}

function isWatchedListing(value: unknown): value is WatchedListing {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record['listingId'] === 'string' &&
    Array.isArray(record['priceNotes']) &&
    record['priceNotes'].every((point) => isPricePoint(point, MAX_PRICE)) &&
    (record['quote'] === null || isPrice(record['quote'])) &&
    (record['imported'] === undefined ||
      (isStoredListing(record['imported'], false) &&
        record['listingId'] === record['imported'].id)) &&
    (record['lastSeen'] === undefined ||
      (isStoredListing(record['lastSeen'], true) && record['listingId'] === record['lastSeen'].id))
  );
}

@Injectable({ providedIn: 'root' })
export class WatchlistStore {
  private readonly document = inject(DOCUMENT);
  private readonly storageIssue = signal(false);
  private readonly watchlist = signal<readonly WatchedListing[]>(this.read());

  readonly entries = this.watchlist.asReadonly();
  readonly storageUnavailable = this.storageIssue.asReadonly();
  readonly savedIds = computed(() => new Set(this.entries().map(({ listingId }) => listingId)));

  toggle(listingId: string, lastSeen?: Listing): void {
    const items = this.entries();
    this.save(
      this.savedIds().has(listingId)
        ? items.filter((entry) => entry.listingId !== listingId)
        : [...items, { listingId, priceNotes: [], quote: null, lastSeen }],
    );
  }

  updateSaved(inventory: ReadonlyMap<string, Listing>): void {
    let changed = false;
    const items = this.entries().map((entry) => {
      const latest = inventory.get(entry.listingId);
      if (!latest?.seenOn || (entry.lastSeen?.seenOn ?? '') >= latest.seenOn) return entry;
      changed = true;
      const prices = new Map(
        [...(entry.lastSeen?.history ?? []), ...latest.history].map((point) => [point.date, point]),
      );
      const history = [...prices.values()]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-MAX_PRICE_OBSERVATIONS);
      return { ...entry, lastSeen: { ...latest, history } };
    });
    if (changed) this.save(items);
  }

  addImported(listing: Listing): boolean {
    const items = this.entries();
    if (items.some(({ imported }) => imported?.url === listing.url)) return false;
    this.save([
      ...items,
      { listingId: listing.id, priceNotes: [], quote: null, imported: listing },
    ]);
    return true;
  }

  record(listingId: string, price: number | null, quote: number | null): void {
    const date = localDateStamp();
    this.save(
      this.entries().map((entry) =>
        entry.listingId !== listingId
          ? entry
          : {
              ...entry,
              quote,
              priceNotes:
                price === null
                  ? entry.priceNotes
                  : [
                      ...entry.priceNotes.filter((point) => point.date !== date),
                      { amount: price, date },
                    ],
            },
      ),
    );
  }

  private read(): readonly WatchedListing[] {
    try {
      const raw = this.document.defaultView?.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const data: unknown = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter(isWatchedListing);
    } catch {
      this.storageIssue.set(true);
      return [];
    }
  }

  private save(entries: readonly WatchedListing[]): void {
    this.watchlist.set(entries);
    try {
      const storage = this.document.defaultView?.localStorage;
      if (!storage) throw new Error('Browser storage unavailable');
      storage.setItem(STORAGE_KEY, JSON.stringify(entries));
      this.storageIssue.set(false);
    } catch {
      this.storageIssue.set(true);
    }
  }
}
