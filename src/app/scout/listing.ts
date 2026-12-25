export type Condition = 'new' | 'used';
export type SellerType = 'dealer' | 'private';
export type EntryEvidence = 'confirmed' | 'unknown';

export interface PricePoint {
  readonly date: string;
  readonly amount: number;
}

export interface Listing {
  readonly id: string;
  readonly vehicleId: string;
  readonly year: number;
  readonly make: string;
  readonly model: string;
  readonly trim: string;
  readonly body: string;
  readonly condition: Condition;
  readonly mileage: number | null;
  readonly seller: string;
  readonly sellerType: SellerType;
  readonly city: string;
  readonly distance: number | null;
  readonly entry: EntryEvidence;
  readonly listedOn: string;
  readonly seenOn?: string;
  readonly history: readonly PricePoint[];
  readonly url?: string;
  readonly photo?: { readonly src: string; readonly sample: boolean };
}

export interface WatchedListing {
  readonly listingId: string;
  readonly priceNotes: readonly PricePoint[];
  readonly quote: number | null;
  readonly imported?: Listing;
  readonly lastSeen?: Listing;
}

export interface Snapshot {
  readonly date: string;
  readonly listings: readonly Listing[];
}

export function listingTitle(listing: Listing): string {
  return [listing.year, listing.make, listing.model, listing.trim].filter(Boolean).join(' ');
}

export function localDateStamp(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function listingUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
