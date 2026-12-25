# Private live inventory

The worker serves the Angular app after Cloudflare Access authenticates the visitor. Auto.dev data is rendered in that app. The public GitHub Pages deployment uses only the sample inventory. The two origins have their own phone-local watchlists.

## First deploy

1. Create an [Auto.dev Free account](https://www.auto.dev/pricing) and create an API key in its dashboard.
2. Use a Cloudflare Workers Free account. From the repo root, install dependencies with `npm ci`, authenticate with `npx wrangler login`, and run `npx wrangler d1 create stickshift-scout`. Copy `worker/wrangler.example.jsonc` to `worker/wrangler.jsonc` and fill in the actual database ID. Set `workers_dev` to `true` for a hosted `workers.dev` URL. Leave preview URLs disabled.
3. Build the app and deploy the worker.

   ```sh
   npm run worker:typecheck
   npm run build
   npx wrangler d1 migrations apply stickshift-scout --remote -c worker/wrangler.jsonc
   npx wrangler deploy -c worker/wrangler.jsonc
   ```

4. In Cloudflare, open the worker's **Settings → Domains & Routes → workers.dev** and enable Cloudflare Access. Use an allow policy for your own email address. Set the Access team domain, without `https://`, and the application's audience from Cloudflare. Paste the Auto.dev API key only into Wrangler's secret prompt.

   ```sh
   npx wrangler secret put ACCESS_TEAM_DOMAIN -c worker/wrangler.jsonc
   npx wrangler secret put ACCESS_AUDIENCE -c worker/wrangler.jsonc
   npx wrangler secret put AUTO_DEV_API_KEY -c worker/wrangler.jsonc
   ```

5. Open your worker URL from the phone and sign in through Cloudflare Access. The dashboard shows the time of the last successful snapshot. Inventory appears after the first scheduled run at 13:00 UTC.

The protected page requires a valid Access assertion. Installing the workflow, visiting the app, and applying filters do not make provider requests. Remove the API key to suspend refreshes and prevent the app from serving stored provider data. If you leave Auto.dev, purge the D1 database and clear locally saved provider listings in your browser under the provider's [retention terms](https://www.auto.dev/terms).

## Cache and coverage

- One attempt per UTC day is claimed in D1 before the first call. The job reads up to six 20-row pages for each door count (four doors and five-door body styles). The ceiling is **12 calls per day and 372 per 31-day month**. There are no extra VIN, specification or photo API requests. The app displays the photo URL returned on a listing when available.
- A failure leaves the last successful snapshot available. The app labels it delayed after 36 hours. Duplicate invocations cannot take the same daily claim. A capped result is flagged in the app and excluded from market trends.
- Search starts at Louisville ZIP 40241 with a 150-mile radius and no price cap. The feed covers dealer listings, with two market series for new and used vehicles. Private sellers can still be saved by link. Provider fields do not confirm touch-to-unlock or push-button start, so live candidates are marked **Needs verification**. Photos are loaded from the provider-supplied URLs when available.
- Asking-price observations update when the seller's listing appears in a successful scan. The saved copy shows when it was last seen. Absence from a scan does not establish that a vehicle sold.
