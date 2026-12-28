# E-LOKISHINI MALL

The mall runs at [e-lokishini.sgcnetwork.co.za](https://e-lokishini.sgcnetwork.co.za/). Its Cloudflare route reads the storefront from the SGC origin. Orders and accounts use the elokishini-mall function on SGC's Supabase project.

## Build

Use Node.js 22 or later. From this folder run `npm ci`, `npm test` and `npm run build`. The build compiles the UI, updates the app cache and refreshes the mall asset version in the Cloudflare router. Images, fonts and icons live in the adjacent mall-static directory.

## Release

Review the changes in this folder, mall-static and cloudflare/website-router.js together. Publish the new static files on SGC and deploy the matching router. Check the live SGC subdomain with a fresh load. Changes to the account service are deployed separately in the SGC Supabase project.

## PayFast hosted checkout

The mall uses SGC Network's shared live merchant details. Customers are sent to the PayFast payment page and may see SGC Network as the merchant. No separate login or payment credentials are needed in the mall dashboard.

Under **Owner → Payments**, **Check setup** checks that the shared settings are present. **Enable checkout** and **Pause payments** control new checkouts. The dashboard separately shows whether a real mall payment has ever been confirmed. The API connection check used by the old setup is no longer required for hosted payments.

Only verified, publicly listed stores can accept customer payments. Sample orders and the owner’s own test orders are free. **Pause payments** blocks new public checkouts. Previously issued PayFast forms may still complete. The server creates a delivery order only after PayFast confirms a valid, matching payment. A shopper returning from PayFast can check **My orders** for confirmation. Do not pay again while confirmation is pending. Checkouts expire after 30 minutes. Late, duplicate and unmatched amounts on known checkouts go to the refund queue.

## Manual EFT payouts

1. Approved vendors and drivers enter their South African bank details under **Earnings → Add account**. Only the owner can reveal the account number while reviewing an outstanding transfer.
2. After delivery, go to **Owner → Payments → Outstanding**. The vendor earns 90% of products, the mall earns 10%, the driver earns the full delivery fee and SGC earns the 1.5% handling fee. PayFast processing costs are shown separately in **Receipts**. The collecting account must cover those costs.
3. Confirm the recipient independently, select **Review bank details** and **Reserve for settlement**. Make the EFT in your banking app. The mall never sends a transfer. To release an unused reservation, first confirm that no payment went through.
4. Select **Record settlement** with a unique bank reference after confirmation. For retained shares, record the accounting reference once reconciled. Use **Settled** to check the recorded entries. Each tab can export its filtered records, without bank account numbers.

## Full refunds

Paid cancellations open a refund request. A shopper can also request a refund on a delivered order under **My orders**.

In **Owner → Payments → Refunds**, resolve any reserved EFT, then find the payment in your PayFast dashboard using its transaction ID. Check whether a refund is pending or has already been issued before sending any money. For eligible transactions, issue the full refund once. After PayFast shows completion, choose **Record a completed refund**, enter the refund reference and confirm the full amount. Recording sends no money. The receipt identifies the owner as the source and the reference stays in the owner’s report.

**Check refund status** can retrieve the result automatically if the separate PayFast refund API is available. **Refund through the PayFast API** is an optional alternative for eligible payments. Choose only one route and verify uncertain outcomes in PayFast. Full refunds cancel unsettled shares and flag paid amounts for recovery. Use **Record recovery** after reconciliation. The mall tracks full refunds only.

## Owner access

Open [Owner access](https://e-lokishini.sgcnetwork.co.za/#owner). The owner account is already active. Sign in with the verified SGC email and password, then switch views from the owner bar.

1. Choose **Try a full order** or **My store**. The private store starts with a R100 meal. You can edit it under **Vendor → Products**.
2. Place an order at your store as **Shopper**. The delivery code is on **My orders**.
3. Switch to **Vendor**, accept the order and mark it ready for pickup.
4. Switch to **Driver**, accept the delivery and confirm pickup. Use **View code as shopper** to check the code and **Continue as driver** to finish.
5. Under **Owner → Commissions**, select **My tests**. For R100 in products and a 4 km pin, the shopper total is R126.50. The vendor earns R90, the mall earns R10, SGC Network earns R1.50 and the driver earns R25. **Mall orders** keeps other transactions separate.

Your store and driver profile start in private mode. The settings buttons in the Vendor and Driver views control listing your store and receiving other jobs in your area. Orders you place in your own store always stay private. Public sample stores still use the separate device preview.

All three linked profiles use the verified owner's existing session. Only the server can authorise these views. The assigned roles for independent shoppers, vendors and drivers do not change.

## Partner directory

In [Owner access](https://e-lokishini.sgcnetwork.co.za/#owner), open **Vendors** or **Drivers**. Select a profile to review contact and service details, orders and earnings. The owner can review applications, pause new work, resume a profile and remove a partner. Paused partners can finish open orders. Deletion closes their sessions, removes their listing and retains their record in **Deleted** for reporting. Restoring a record returns it to paused status.

Use **Add vendor** or **Add driver** to create a profile. Copy the one-use setup link and share it privately with that partner. The partner enters the matching email, sets a password and submits documents for review. No email is sent automatically. Links expire after 48 hours. **New setup link** replaces an unused invitation.

The **Commissions** page counts paid deliveries and excludes open or confirmed refunds from earnings. Enter company costs against each order once, including zero if appropriate. Mall profit is the 10% product commission less those costs. Handling belongs to SGC Network and is counted separately. Profit stays pending until all delivered orders in the group have costs. Vendor and driver lists are different views of the same orders. Do not add their totals together. Each list can export its current filter as a CSV.

## Vendor applications

New and invited vendors submit an ID or passport, proof of address and a bank confirmation letter. Registered businesses also include a business registration certificate. Food, Bakery and Pizza stores must include a food safety certificate. Other stores answer whether the certificate applies and provide it if they answer yes.

Use a clear JPG, PNG or WebP photo or screenshot of each document, up to 10 MB each. For PDFs, capture the relevant page. Use sample documents during tests. The preview stays on the device until the vendor selects **Submit documents**. Vendors can replace the full set while it awaits review.

In **Owner → Vendors**, choose a vendor and select **Review documents**. Check the declarations and photos before approving. Choose **Request new photos** to ask for corrections through the dashboard. Approved document photos are encrypted and retained for viewing by the vendor and the mall owner. Vendors can open Documents and update the entire set; owners can view it later and request updated documents. Replacement requires fresh approval. Declined or deleted profiles lose their document photos. Older approvals without photos require resubmission. Documents are excluded from the public catalogue, orders and CSV reports.

Public listings require approval, a saved pickup pin and at least one available product. Switching into a food category without an approved food certificate pauses the public listing until the owner reviews an updated submission. Private owner test orders require no documents.

## Vendor dashboard

Open [Vendor sign in](https://e-lokishini.sgcnetwork.co.za/#vendor) or select Vendor from the owner bar. Under **My store** upload a cover, logo and two gallery pictures. Each upload saves immediately. Use **Save store details** for trading hours, description, category, address and contact details. The owner test store stays private unless listed.

**Products** supports two photos per item, price in rand, size or unit, SKU, description and availability. Hide an item temporarily or delete it to remove it from the catalogue. **Store preview** shows the products shoppers will see. Public availability requires an approved store with at least one listed product. **Orders** and **Earnings** show sales and the vendor's share.

The dashboard data service and invitation logic run in the SGC project. Keep service credentials and membership records out of this repository.

## South African delivery areas

The storefront starts in a national view. Select **Deliver to** and then enter a province, city, town or village and an optional suburb or township. Any South African place can be typed. The suggestions are examples and area names from listed stores. The app uses these place names to match stores and drivers. Checkout also checks the distance between the store and shopper pins. The shopper should check that the street address and pin match.

### Checkout and delivery prices

In **Vendor → My store**, save the pickup pin with the address. Shoppers choose a delivery pin at checkout. They can use their device location, tap the map, or paste latitude and longitude. The interactive map loads tiles from OpenStreetMap only when opened. The sample store and private test checkout offer example pins for the four bands. A private store without a pin uses a labelled sample pickup point.

The server calculates straight-line distance to the nearest metre and applies these prices.

| Pin distance | Driver earns |
| --- | --- |
| Up to 3 km | R20 |
| Over 3 km to 5 km | R25 |
| Over 5 km to 10 km | R35 |
| Over 10 km to 15 km | R45 |

Beyond 15 km, checkout stops. These distances do not account for roads. Changing the pin requests a new quote. The server rechecks the cart, distance and quote when the order is placed.

The shopper pays for the products plus delivery and a 1.5% SGC Network handling fee on products, with no minimum. The mall takes 10% of products and the vendor receives the remainder. Each percentage rounds once to the nearest cent per order. The driver receives the full delivery fee. Statements keep the original amounts for earlier orders.

Only an assigned driver sees the pickup pin. The delivery pin appears when the order is ready for pickup. The server clears it on completion or cancellation and retains the distance for statements. Neither pin appears in public listings or CSV files.

Vendors and drivers can choose their whole town or a specific suburb. A suburb limits the profile to matching orders there. A store can change its area under **My store** after open orders are complete. Drivers can use **Change area** on **Deliveries** after finishing assigned jobs. Private tests remain available to the owner's own driver profile.

The street, stand or landmark is optional while browsing. You can add a unit and four-digit postal code. Enter or edit these details at checkout using fictional information during testing. The app remembers the area locally and keeps the street details out of local storage. Signed-in orders store the address with the order. It is visible to the shopper, the owner and the assigned driver during delivery. Vendors see the delivery area. Public sample orders use a sample address in their saved history.

## Driver documents

Go to [Driver](https://e-lokishini.sgcnetwork.co.za/#driver) and create an account or sign in. Under **Deliveries**, select **ID** or **Passport** and add a separate photo of the driver’s licence. Each photo can be a JPG, PNG or WebP up to 10 MB. Use sample documents when testing. Select **Submit documents**. Drivers can view and replace both photos at any time from Documents; replacements require fresh approval.

In **Owner → Drivers**, select the driver and open **Review documents**. Check both images before approving. **Request new photos** puts a message on the driver dashboard. Approved photos and the review date are retained securely. Only the driver and the mall owner can open them. The owner can request updated documents; after a replacement, the driver needs approval again. They are excluded from order data and CSV reports.

New mall jobs require approved documents for existing drivers, new drivers and the owner's driver profile when listed. Previously accepted orders can still be completed. Private test orders need no documents.

## Driver alerts and order status

Open [Driver sign in](https://e-lokishini.sgcnetwork.co.za/#driver). Approved drivers can choose **Go online** on the **Deliveries** page. New jobs appear for online drivers who cover the delivery area. The service offers public orders once PayFast confirms payment. The dashboard checks for changes every five seconds while visible. **View order** takes the driver to the offer. Going offline stops new offers and keeps accepted deliveries accessible.

The order card says **ORDER TO BE COLLECTED** until the first driver selects **Accept delivery**. The server assigns that driver under a row lock. Other drivers lose the offer, and the shopper, vendor, driver and owner see **DELIVERY IN PROGRESS**. Store preparation appears separately. The driver can confirm pickup only after the vendor selects **Ready for pickup**. The shopper’s address and phone are available to the assigned driver from readiness until the job ends. Delivery codes, cancellations, completion and commissions follow the usual rules.

Choose **Enable notifications** on a supported device and grant browser permission. Keep the mall open unless the dashboard confirms background alerts are available. Device alerts require an active login. With the updated dispatch and push services, they also work when the app is closed and cover new offers, pickup readiness and cancellation of accepted jobs. Sign-out removes that session’s registrations. After signing back in, check the setting on each device. If notifications are unavailable, leave the driver dashboard open for in-app alerts.

For a private test, use the owner bar to shop at your own store. Prepare the order as the vendor and mark it ready. Switch to **Driver** and accept the delivery. A separate driver account will never get your private test orders. Sample stores stay in the local preview.

The matching Supabase service handles driver eligibility, pickup checks and Web Push delivery. Keep private signing keys and device subscriptions out of the storefront.
