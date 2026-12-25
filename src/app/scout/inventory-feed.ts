import type { Condition, Listing, PricePoint } from './listing';

export const INVENTORY_ELEMENT_ID = 'scout-inventory';
export const MAX_PRICE_OBSERVATIONS = 90;

export type MarketPoint = PricePoint & { readonly count: number };
export type PriceSeries = Readonly<Record<Condition, readonly MarketPoint[]>>;

export interface LiveInventory {
  readonly capturedAt: string | null;
  readonly limited: boolean;
  readonly listings: readonly Listing[];
  readonly market: PriceSeries;
}
