# E-Lokishini Mall website operations

The public website runs on the SGC Network subdomain. Its data and scheduled jobs use the existing Supabase project. The changes in database/01 through 06 are incremental migrations for this installation. They are already applied. Do not replay them against production. Keep the existing payment integration and settings intact.

## Owner routine

Open **Owner access** and sign in with the verified SGC account. On first use, pair an authenticator on the owner's own device and confirm the six-digit code. Never copy setup keys into support tickets. Use the existing SGC identity recovery process for a lost factor.

Open **Operations** for live orders, website status, notifications, completed period reports, product review, permissions, expiry reminders and administrative activity. The page refreshes every 30 seconds while visible. Check oldest active orders first. Administrative entries labelled Requested indicate an attempt. Verify the result on the affected record.

* A store that is open with available stock but no eligible driver triggers an owner notification. Check clearance, online status, area, outstanding offers and current assignments. Confirm that the store has selected its actual pickup point.
* An unclaimed order triggers follow-up after five minutes. If a vendor has not accepted within ten minutes, the owner and vendor receive an escalation. Contact the vendor and shopper before deciding how to proceed. The timer never cancels an order or starts a refund.
* Preparation taking ten minutes longer than the store estimate, or 40 minutes in total if the estimate is missing, triggers a delay alert. A ready, assigned or en-route order with no update for 45 minutes can also trigger an alert. Review the live order before taking action.
* For a reported delivery failure, open **Support**, locate the order and reference, contact the parties, and record the agreed resolution. No photo or incident report completes an order. Use the existing delivery confirmation process for a successful handover.
* Open cases have a 24-hour response target. A follow-up by the requester preserves the deadline. A support response pauses the clock until the customer replies. Overdue cases trigger daily reminders. Customers can rate resolved cases once.

## Staff access

Staff use separate verified shopper accounts. In **Operations → Staff access**, grant only the needed areas. Operations allows reports and active order summaries. Moderation allows listing decisions. Support allows access to all support cases. Saving a change ends the affected sessions. After signing in again, staff use **Account → Notifications & account settings**. Clear all permissions on the staff entry to revoke access.

## Partners and shoppers

* Vendors can download the CSV template and preview imports under **Operations**. Export the spreadsheet as UTF-8 CSV. The six columns are SKU, title, price in rand, stock, unit and description. Keep the headings from the template. Maximum store size is 60 products. A duplicate SKU or invalid row cancels the batch. Images and variant options are editable individually. New and materially edited products require review. Existing product approvals are preserved.
* Store hours use South African time. Temporary closures are inclusive. A manual offline switch always wins. Partners and owners can enter expiry dates for individual documents. Reminder dates do not change document approval.
* Eligible drivers can opt in under **Deliveries → Enable nearby offers**. Recent positions are used to prioritise pickup proximity. The driver must accept a two-minute offer. After expiry the scheduler looks for the next eligible driver. Open offers remain available when no fresh position can be used. Capacity is one active public job per driver.
* Address suggestions use saved order history, local area matches and browser autofill. Always confirm the delivery pin. Straight-line distance determines the existing fee. Driving estimates require an approved routing service. The site never substitutes a straight-line estimate for a road route.
* A saved browser cart can be resumed for seven days subject to current prices and stock. A guest can request a single-use link with their email and optional seven-character order reference. Registered shoppers can delete profile details in account settings after resolving open obligations.

## Monitoring and recovery

The minute job handles deadlines, queued email, expiring offers and homepage checks. The separate coverage job runs every five minutes. The daily job runs at 00:10 South African time and creates snapshots of the previous completed day, week and month. Daily reports are point-in-time summaries. Verify any later adjustments against the order records.

The backup task encrypts selected operational tables in the same database and checks decryption and reconstruction in temporary tables. It keeps seven days and flags a failure when source relations exceed 32 MB. It excludes accounts, identity documents, credentials, financial ledgers and external assets. A successful check cannot establish disaster recovery for the full project. Monitor the last verified date. Arrange protected independent backups and an isolated recovery drill before relying on them. Never publish private records, backups or secrets in the repository.

For a recovery rehearsal, restore only into an isolated environment with test credentials and outgoing email, push, scheduled work and payment calls disabled. Check record counts, relationships, access control and order history before authorising any production recovery. The shared SGC project also contains other services.

## Release checks

Run `npm test` and `npm run build` from mall-source. Commit the generated mall-static files and matching router version together. The E-Lokishini browser checks workflow uses intercepted requests, fictional accounts and mobile and desktop viewports. It runs when the browser test file changes and can be started manually. Never load-test production or use real payment details in these tests.

