import { get, put } from '@vercel/blob';

import type { LiveInventory } from '../src/app/scout/inventory-feed';

import type { InventoryStorage } from './inventory-refresh';

const SNAPSHOT = 'inventory/latest.json';
const STORAGE_TIMEOUT_MS = 8_000;

export const inventoryStorage: InventoryStorage = {
  async claim(day) {
    const pathname = `inventory/claims/${day}.txt`;
    try {
      await put(pathname, 'attempted', {
        access: 'private',
        allowOverwrite: false,
        ttlDays: 3,
        abortSignal: AbortSignal.timeout(STORAGE_TIMEOUT_MS),
      });
      return true;
    } catch (error) {
      // A timeout is ambiguous. Never query the provider unless this invocation received a successful write.
      const existing = await get(pathname, {
        access: 'private',
        useCache: false,
        abortSignal: AbortSignal.timeout(STORAGE_TIMEOUT_MS),
      });
      if (existing?.statusCode === 200) return false;
      throw error;
    }
  },

  async read(fresh = false) {
    const blob = await get(SNAPSHOT, {
      access: 'private',
      useCache: !fresh,
      abortSignal: AbortSignal.timeout(STORAGE_TIMEOUT_MS),
    });
    if (!blob) return null;
    if (blob.statusCode !== 200) throw new Error('Unexpected inventory cache response');
    const inventory = (await new Response(blob.stream).json()) as LiveInventory;
    return { inventory, etag: blob.blob.etag };
  },

  async publish(inventory, etag) {
    await put(SNAPSHOT, JSON.stringify(inventory), {
      access: 'private',
      allowOverwrite: etag !== undefined,
      ifMatch: etag,
      cacheControlMaxAge: 60,
      abortSignal: AbortSignal.timeout(STORAGE_TIMEOUT_MS),
    });
  },
};
