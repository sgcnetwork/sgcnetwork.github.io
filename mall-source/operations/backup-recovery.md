# E-Lokishini Mall — backup and recovery runbook

Status: database integrity checks passed on 2026-12-28. A physical/logical backup has not yet been restored into an isolated environment. Production is a shared SGC Network Supabase project on the Free plan. Never use the production restore operation for a rehearsal.

## Production backup procedure
1. Confirm the legal operator's authorised encrypted backup destination, retention policy and recovery owners. Do not store any customer, driver, vendor, document, payment credential or secret in a public repository.
2. Review the project backup capability and costs in Supabase Dashboard > Database > Backups. If no provider backup is available, arrange a secure logical export through the official Supabase CLI using an authorised database connection; protect the dump with encryption and restricted access. Include database schema and data, separately secure Storage objects, Edge Function versions, Auth settings, environment variables and other infrastructure configuration. Keep payment and email credentials outside source code.
3. Record the UTC backup timestamp, file checksum, asset inventory, database version, release commit and authorised custodian. Verify that the backup can be read without exposing its contents.
4. Establish daily backup monitoring appropriate to the selected plan, and document failure alerts. Confirm recovery point and recovery time objectives with the owner.

## Isolated recovery drill
1. Obtain owner approval for any paid temporary environment. Restore only into a new isolated project or controlled encrypted local Postgres environment. Disable outgoing email, payment provider calls, webhooks, delivery push, scheduled tasks and external triggers before connecting restored systems to the network. Do not use the live domain or credentials.
2. Restore schema, data and permitted assets. Verify RLS, function privileges, document access, member counts, catalogue counts, payment/order relationships and settlement balancing. Use synthetic orders and test credentials only.
3. Run the marketplace build tests and the isolated UI workflow tests. Verify sign-in, email verification, stock reservations and recovery, driver assignment, order statuses, refund records, and settlement calculations.
4. Record the backup date, restore duration, integrity results, missing records, corrective action and approval. Safely dispose of the test copy per retention policy after approval.
5. In an actual incident, preserve the damaged database for investigation, confirm the restore point, obtain owner approval and reconcile later verified PayFast receipts before reopening payments. Confirm Postgres roles, app keys, mail and payment verification separately.

## Read-only validation SQL
See `backup-integrity-check.sql`. This checks the current database, not the existence of a restorable backup. A successful integrity check is not a substitute for a restore drill.
