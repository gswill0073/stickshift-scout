# Stickshift Scout

An Angular 22 prototype for finding manual cars with four passenger doors, pocket-fob entry and push-button start within 150 miles of Louisville, KY.

## Run locally

```sh
npm ci
npm start
```

Open `http://localhost:4200`. Use a supported Node.js 24 release (`.nvmrc` records the tested version). For a static production build, run `npm run build` and serve `dist/stickshift-scout/browser`. Hash-based routing supports static hosts with a repository subpath.

## Prototype data

The dashboard, recent activity and market charts use fictional fixtures. Listing photos are generated illustrations. Multiple offers for a sample VIN group are collapsed to the lowest known asking price, with the other offer prices listed on the card. The same logic feeds market medians. Comparable prices use matching make, model, trim and condition. Used comps also stay within one model year and 15,000 miles. New comps use the same model year. The watchlist saves entries, asking-price notes and out-the-door quotes in the current browser. A pasted listing link can include a direct photo URL.

The GitHub Pages build uses the sample catalog. See `src/app/scout/demo-inventory.ts` for the fixture data and `market-prices.ts` for the current pricing rules.

## Publish to GitHub Pages

In the repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Pull requests targeting `main` run the formatting check and production build. A push to `main` publishes the build. You can also run **Build and deploy to GitHub Pages** manually from the Actions tab with `main` selected.

After a successful deployment, the site is available at `https://gswill0073.github.io/stickshift-scout/`.

## Enable private live inventory

The [inventory worker setup](worker/README.md) covers the Auto.dev key, Cloudflare Access, and the free-tier request limits. GitHub Pages continues to host the public sample build. The private live site uses the same Angular build, with its own browser-local watchlist.
