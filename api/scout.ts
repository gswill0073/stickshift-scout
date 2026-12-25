import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { INVENTORY_ELEMENT_ID } from '../src/app/scout/inventory-feed';
import { inventoryStorage } from '../server/inventory-blob';
import { EMPTY_INVENTORY } from '../server/inventory-refresh';

const NO_STORE = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
const SHELL = join(process.cwd(), 'dist/stickshift-scout/shell/index.html');

function authorized(request: Request, password: string): boolean {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith('Basic ')) return false;
  const expected = Buffer.from(`scout:${password}`).toString('base64');
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(header.slice(6)), digest(expected));
}

export async function GET(request: Request): Promise<Response> {
  const password = process.env['SCOUT_PASSWORD'];
  if (!password)
    return new Response('Set SCOUT_PASSWORD to activate Stickshift Scout.', {
      status: 503,
      headers: NO_STORE,
    });
  if (!authorized(request, password)) {
    return new Response('Sign in to Stickshift Scout.', {
      status: 401,
      headers: {
        ...NO_STORE,
        'WWW-Authenticate': 'Basic realm="Stickshift Scout", charset="UTF-8"',
      },
    });
  }

  let inventory = EMPTY_INVENTORY;
  if (process.env['AUTO_DEV_API_KEY']) {
    try {
      inventory = (await inventoryStorage.read())?.inventory ?? EMPTY_INVENTORY;
    } catch {
      console.error('Stickshift Scout inventory cache could not be read');
    }
  }

  const shell = await readFile(SHELL, 'utf8');
  const embedded = JSON.stringify(inventory).replaceAll('<', '\\u003c');
  const script = `<script id="${INVENTORY_ELEMENT_ID}" type="application/json">${embedded}</script>`;
  return new Response(
    shell.replace('</head>', () => `${script}</head>`),
    {
      headers: { ...NO_STORE, 'Content-Type': 'text/html; charset=utf-8' },
    },
  );
}
