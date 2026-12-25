import { createRemoteJWKSet, jwtVerify } from 'jose';

import { INVENTORY_ELEMENT_ID } from '../src/app/scout/inventory-feed';
import { EMPTY_INVENTORY, readInventory, refreshInventory } from './cache';

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  AUTO_DEV_API_KEY?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUDIENCE?: string;
}

let keys: ReturnType<typeof createRemoteJWKSet> | undefined;
let keyIssuer: string | undefined;

async function hasAccess(request: Request, env: Env): Promise<boolean> {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  const domain = env.ACCESS_TEAM_DOMAIN;
  if (
    !token ||
    !domain ||
    !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(domain) ||
    !env.ACCESS_AUDIENCE
  ) {
    return false;
  }
  try {
    const issuer = `https://${domain}`;
    if (!keys || issuer !== keyIssuer) {
      keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer), {
        timeoutDuration: 4000,
      });
      keyIssuer = issuer;
    }
    await jwtVerify(token, keys, { issuer, audience: env.ACCESS_AUDIENCE, algorithms: ['RS256'] });
    return true;
  } catch {
    return false;
  }
}

async function appPage(request: Request, env: Env): Promise<Response> {
  // Do not expose licensed supply as a general-purpose JSON endpoint.
  if (!(await hasAccess(request, env))) {
    return new Response('Stickshift Scout requires Cloudflare Access.', {
      status: 403,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  const assetHeaders = new Headers(request.headers);
  assetHeaders.delete('If-None-Match');
  assetHeaders.delete('If-Modified-Since');
  const page = await env.ASSETS.fetch(new Request(request, { headers: assetHeaders }));
  if (!page.ok || !page.headers.get('content-type')?.includes('text/html')) return page;

  let inventory = EMPTY_INVENTORY;
  if (env.AUTO_DEV_API_KEY) {
    try {
      inventory = await readInventory(env.DB);
    } catch (error) {
      console.error('Inventory cache read failed', error);
    }
  }
  const embedded = JSON.stringify(inventory).replaceAll('<', '\\u003c');
  const headers = new Headers(page.headers);
  headers.set('Cache-Control', 'private, no-store');
  headers.delete('ETag');
  headers.delete('Content-Length');
  return new HTMLRewriter()
    .on('head', {
      element(head) {
        head.append(
          `<script id="${INVENTORY_ELEMENT_ID}" type="application/json">${embedded}</script>`,
          { html: true },
        );
      },
    })
    .transform(new Response(page.body, { status: page.status, headers }));
}

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    return path === '/' || path === '/index.html'
      ? appPage(request, env)
      : env.ASSETS.fetch(request);
  },
  async scheduled(controller, env) {
    if (!env.AUTO_DEV_API_KEY || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUDIENCE) return;
    await refreshInventory(env.DB, env.AUTO_DEV_API_KEY, controller.scheduledTime);
  },
} satisfies ExportedHandler<Env>;
