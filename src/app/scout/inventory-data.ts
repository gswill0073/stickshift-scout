import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

import { DEMO_DATE, DEMO_LISTINGS, demoSnapshots } from './demo-inventory';
import { INVENTORY_ELEMENT_ID, type LiveInventory } from './inventory-feed';
import { marketSeries } from './market-prices';

const SAMPLE_SNAPSHOTS = demoSnapshots(DEMO_LISTINGS);
const SAMPLE_MARKET = {
  new: marketSeries(SAMPLE_SNAPSHOTS, 'new'),
  used: marketSeries(SAMPLE_SNAPSHOTS, 'used'),
};
const STALE_AFTER_MS = 36 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class InventoryData {
  private readonly document = inject(DOCUMENT);
  private readonly live = this.read();
  readonly isLive = this.live !== null;
  readonly capturedAt = this.live?.capturedAt ?? null;
  readonly isStale =
    this.capturedAt !== null && Date.now() - Date.parse(this.capturedAt) > STALE_AFTER_MS;
  readonly limited = this.live?.limited ?? false;
  readonly listings = this.live?.listings ?? DEMO_LISTINGS;
  readonly market = this.live?.market ?? SAMPLE_MARKET;
  readonly activityThrough = this.isLive ? (this.capturedAt?.slice(0, 10) ?? '') : DEMO_DATE;
  readonly activityFrom = this.activityThrough
    ? new Date(Date.parse(this.activityThrough) - 3 * 86_400_000).toISOString().slice(0, 10)
    : '';
  readonly label = this.isLive
    ? this.capturedAt
      ? 'Cached inventory'
      : 'Awaiting inventory'
    : 'Sample data';

  private read(): LiveInventory | null {
    const bootstrap = this.document.getElementById(INVENTORY_ELEMENT_ID);
    if (!bootstrap) return null;
    try {
      const inventory = JSON.parse(bootstrap.textContent ?? '') as LiveInventory | null;
      if (
        inventory &&
        Array.isArray(inventory.listings) &&
        Array.isArray(inventory.market?.new) &&
        Array.isArray(inventory.market?.used) &&
        (inventory.capturedAt === null || Number.isFinite(Date.parse(inventory.capturedAt)))
      )
        return inventory;
    } catch {
      // An invalid private snapshot must never appear as live sample data.
    }
    return { capturedAt: null, limited: false, listings: [], market: { new: [], used: [] } };
  }
}
