# Home sketch publishing

Run from `web`. Vite reads `public/sketches` directly. To regenerate the images, start `npm run dev` and run `node scripts/render-sketches.mjs` with Playwright and ffmpeg installed.

For a local rehearsal, run `npm run build`, `npm run sketches:publish`, then `npx wrangler dev --local --env local`. The default publisher writes only to local Wrangler storage.

## First cutover

Enable R2 in the Cloudflare dashboard. Keep both buckets private. For beta:

1. Run `npx wrangler r2 bucket create steam-artwork-sketches-beta` once.
2. Run `npm run sketches:publish -- --beta`. Wait for all 14 files to verify.
3. Uncomment the beta `SKETCHES` block in `wrangler.toml`, then release beta through the normal workflow. Check that `/sketches/chase.gif` and `/sketches/chase.png` redirect to hashed images and that Home plays after loading.
4. Repeat separately for production using `steam-artwork-sketches`, `--prod` and the top-level binding. Until then, leave the static originals in place. Removing a binding and redeploying restores static serving while those files remain.

After both environments pass, stop tracking `public/sketches` with `git rm -r --cached public/sketches`, ignore the directory in `web/.gitignore`, and exclude `/sketches/` in `public/.assetsignore` so local renders are not uploaded as Worker assets. Regenerate on fresh checkouts before local development.

## Later updates

Render the complete set and rerun the publisher with the intended target. No Worker deployment is needed for replacement artwork. Each upload is read back and compared before the manifest switches. Stable URLs cache redirects for one minute; keep old hashed objects available for cached links. Do not publish two releases concurrently to the same bucket.
