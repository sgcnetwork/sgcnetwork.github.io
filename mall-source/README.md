# E-LOKISHINI MALL

The mall runs at [e-lokishini.sgcnetwork.co.za](https://e-lokishini.sgcnetwork.co.za/). Its Cloudflare route reads the storefront from the SGC origin. Orders and accounts use the elokishini-mall function on SGC's Supabase project.

## Build

Use Node.js 22 or later. From this folder run `npm ci`, `npm test` and `npm run build`. The build compiles the UI, updates the app cache and refreshes the mall asset version in the Cloudflare router. Images, fonts and icons live in the adjacent mall-static directory.

## Release

Review the changes in this folder, mall-static and cloudflare/website-router.js together. Publish the new static files on SGC and deploy the matching router. Check the live SGC subdomain with a fresh load. Changes to the account service are deployed separately in the SGC Supabase project.

Checkout remains in test mode. Only completed orders count in statements. The app does not send payments or payouts.

## Owner access

Open [Owner access](https://e-lokishini.sgcnetwork.co.za/#owner). On your first visit select **Activate owner** and use your verified SGC login. After activation, sign in once and switch views from the owner bar.

1. Choose **Try a full order** or **My store**. The private store starts with a R100 meal. You can edit it under **Vendor → Products**.
2. Place an order at your store as **Shopper**. The delivery code is on **My orders**.
3. Switch to **Vendor**, accept the order and mark it ready for pickup.
4. Switch to **Driver**, accept the delivery and confirm pickup. Use **View code as shopper** to check the code and **Continue as driver** to finish.
5. Under **Owner → Commissions**, select **My tests**. A completed R100 order shows R88 for the vendor, R7 for the company and R5 for the driver. **Mall orders** keeps other transactions separate.

Your store and driver profile start in private mode. The settings buttons in the Vendor and Driver views control listing your store and receiving other jobs in your area. Orders you place in your own store always stay private. Public sample stores still use the separate device preview.

All three linked profiles use the verified owner's existing session. Only the server can authorise these views. The assigned roles for independent shoppers, vendors and drivers do not change.
