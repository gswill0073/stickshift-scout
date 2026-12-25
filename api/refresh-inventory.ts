import { handleSchedule } from '@vercel/schedules';

import { inventoryStorage } from '../server/inventory-blob';
import { refreshInventory } from '../server/inventory-refresh';

export const POST = handleSchedule(async ({ scheduledAt }) => {
  if (process.env['VERCEL_ENV'] !== 'production') return;
  const key = process.env['AUTO_DEV_API_KEY'];
  if (!key || !process.env['SCOUT_PASSWORD']) {
    throw new Error('Set AUTO_DEV_API_KEY and SCOUT_PASSWORD on the Production deployment');
  }
  const status = await refreshInventory(inventoryStorage, key, scheduledAt);
  console.info(`Inventory refresh ${status}`);
});
