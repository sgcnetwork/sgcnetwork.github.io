# E-LOKISHINI MALL

The mall runs at [e-lokishini.sgcnetwork.co.za](https://e-lokishini.sgcnetwork.co.za/). Its Cloudflare route reads the storefront from the SGC origin. Orders and accounts use the elokishini-mall function on SGC's Supabase project.

## Build

Use Node.js 22 or later. From this folder run `npm ci`, `npm test` and `npm run build`. The build compiles the UI, updates the app cache and refreshes the mall asset version in the Cloudflare router. Images, fonts and icons live in the adjacent mall-static directory.

## Release

Review the changes in this folder, mall-static and cloudflare/website-router.js together. Publish the new static files on SGC and deploy the matching router. Check the live SGC subdomain with a fresh load. Changes to the account service are deployed separately in the SGC Supabase project.

Checkout remains in test mode. Only completed orders count in statements. The app does not send payments or payouts.
