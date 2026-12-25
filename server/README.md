# Deploy private live inventory on Vercel

## Connect the project

1. In your Vercel **Hobby** account, import `gswill0073/stickshift-scout` as a project with the repository root as its root directory. Use the commit that contains `vercel.json` for your production deployment. If you deploy this branch before merging it, select `codex/vercel-live-inventory` as the Vercel project's production branch. After merging the branch, you can switch the project back to `main`.
2. In the project, open **Storage**, create a **private Blob** store, and connect it to Production. The linked store supplies credentials to the Vercel Functions. Keep Vercel's system environment variables enabled so the scheduled function can recognize production.
3. Under **Settings → Environment Variables**, add these as **Production** secrets.

   | Name               | Value                                                                   |
   | ------------------ | ----------------------------------------------------------------------- |
   | `AUTO_DEV_API_KEY` | API key from your [Auto.dev Free account](https://www.auto.dev/pricing) |
   | `SCOUT_PASSWORD`   | A unique, randomly generated password for your Scout site               |

4. Deploy or redeploy Production so the functions receive the new variables. Open the Vercel URL and sign in as `scout` using `SCOUT_PASSWORD`. Keep the URL on HTTPS.
5. Under **Observability → Schedules**, open **refresh-inventory** and select **Run Schedule** for your first refresh. The schedule also runs every day at 13:00 UTC, within Vercel Hobby's scheduling window. Reload the app after the run succeeds and check **Last refreshed** on the dashboard.

Vercel deployment protection may also be applied to preview URLs. The Scout password protects the live app page on the production URL. The scheduling function uses a private Vercel trigger and has no public refresh URL.

## How calls and storage are bounded

- The job must create a private, date-specific lock before it can contact Auto.dev. Duplicate runs skip the fetch. A provider failure still counts as that day's attempt and leaves the previous snapshot available.
- The daily cap is **12 Auto.dev requests**, or **372 in a 31-day month**. The search uses up to six pages each for listings coded with four or five doors. Opening the site, changing filters, and viewing photos make zero Auto.dev API requests. Photos use the image URL supplied with the listing.
- Blob stores a single latest snapshot and up to 90 days of market points. The app flags a capped search and leaves it out of the market trend. The public GitHub Pages workflow builds the sample app. Watchlist entries stay in the browser that created them and are specific to its site URL.
- The live search covers dealers within 150 miles of ZIP 40241, with new and used manual candidates. Pocket-fob entry and push-button start still need confirmation. You can add a private-sale listing manually.

Remove `AUTO_DEV_API_KEY` and redeploy to pause the feed and stop serving the stored listings. If you leave the data provider, delete the Scout Blob cache and clear saved provider listings on your device according to the [Auto.dev retention terms](https://www.auto.dev/terms).

## Local checks

```sh
npm ci
npm run format:check
npm run build:vercel
```

Use `npm start` for the sample inventory in the Angular development server.
