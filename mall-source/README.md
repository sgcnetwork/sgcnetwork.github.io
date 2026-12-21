# E-LOKISHINI MALL

The mall runs at [e-lokishini.sgcnetwork.co.za](https://e-lokishini.sgcnetwork.co.za/). Its Cloudflare route reads the storefront from the SGC origin. Orders and accounts use the elokishini-mall function on SGC's Supabase project.

## Build

Use Node.js 22 or later. From this folder run `npm ci`, `npm test` and `npm run build`. The build compiles the UI, updates the app cache and refreshes the mall asset version in the Cloudflare router. Images, fonts and icons live in the adjacent mall-static directory.

## Release

Review the changes in this folder, mall-static and cloudflare/website-router.js together. Publish the new static files on SGC and deploy the matching router. Check the live SGC subdomain with a fresh load. Changes to the account service are deployed separately in the SGC Supabase project.

Checkout remains in test mode. Only completed orders count in statements. The app does not send payments or payouts.

## Owner access

Open [Owner access](https://e-lokishini.sgcnetwork.co.za/#owner). The owner account is already active. Sign in with the verified SGC email and password, then switch views from the owner bar.

1. Choose **Try a full order** or **My store**. The private store starts with a R100 meal. You can edit it under **Vendor → Products**.
2. Place an order at your store as **Shopper**. The delivery code is on **My orders**.
3. Switch to **Vendor**, accept the order and mark it ready for pickup.
4. Switch to **Driver**, accept the delivery and confirm pickup. Use **View code as shopper** to check the code and **Continue as driver** to finish.
5. Under **Owner → Commissions**, select **My tests**. A completed R100 order shows R88 for the vendor, R7 for the company and R5 for the driver. **Mall orders** keeps other transactions separate.

Your store and driver profile start in private mode. The settings buttons in the Vendor and Driver views control listing your store and receiving other jobs in your area. Orders you place in your own store always stay private. Public sample stores still use the separate device preview.

All three linked profiles use the verified owner's existing session. Only the server can authorise these views. The assigned roles for independent shoppers, vendors and drivers do not change.

## Partner directory

In [Owner access](https://e-lokishini.sgcnetwork.co.za/#owner), open **Vendors** or **Drivers**. Select a profile to review contact and service details, orders and earnings. The owner can review applications, pause new work, resume a profile and remove a partner. Paused partners can finish open orders. Deletion closes their sessions, removes their listing and retains their record in **Deleted** for reporting. Restoring a record returns it to paused status.

Use **Add vendor** or **Add driver** to create an approved profile. Copy the one-use setup link and share it privately with that partner. The partner enters the matching email and sets a password. No email is sent automatically. Links expire after 48 hours. **New setup link** replaces an unused invitation.

The **Commissions** page uses delivered orders only. Enter company costs against each order once, including zero if appropriate. Company profit is the 7% share less those costs. Profit stays pending until all delivered orders in the group have costs. Vendor and driver lists are different views of the same orders. Do not add their totals together. Each list can export its current filter as a CSV.

## Vendor dashboard

Open [Vendor sign in](https://e-lokishini.sgcnetwork.co.za/#vendor) or select Vendor from the owner bar. Under **My store** upload a cover, logo and two gallery pictures. Each upload saves immediately. Use **Save store details** for trading hours, description, category, address and contact details. The owner test store stays private unless listed.

**Products** supports two photos per item, price in rand, size or unit, SKU, description and availability. Hide an item temporarily or delete it to remove it from the catalogue. **Store preview** shows the products shoppers will see. Public availability requires an approved store with at least one listed product. **Orders** and **Earnings** show sales and the vendor's share.

The dashboard data service and invitation logic run in the SGC project. Keep service credentials and membership records out of this repository.

## South African delivery areas

The storefront starts in a national view. Select **Deliver to** and then enter a province, city, town or village and an optional suburb or township. Any South African place can be typed. The suggestions are examples and area names from listed stores. The app uses the chosen place names to match orders. It does not verify addresses against a map or check distances.

Vendors and drivers can choose their whole town or a specific suburb. A suburb limits the profile to matching orders there. A store can change its area under **My store** after open orders are complete. Drivers can use **Change area** on **Deliveries** after finishing assigned jobs. Private tests remain available to the owner's own driver profile.

The street, stand or landmark is optional while browsing. You can add a unit and four-digit postal code. Enter or edit these details at checkout using fictional information during testing. The app remembers the area locally and keeps the street details out of local storage. Signed-in orders store the address with the order. It is visible to the shopper, the owner and the assigned driver during delivery. Vendors see the delivery area. Public sample orders use a sample address in their saved history.
