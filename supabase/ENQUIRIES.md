# Private website enquiries

The production migration is already applied. The SQL file is a consolidated baseline for a new project. Use a project owner account in Supabase SQL Editor. Never put a service key in the website.

Review recent submissions and any notifications requiring attention:

```sql
select id, created_at, page, state, attempts, next_attempt, last_status, fields
from ptc_private.enquiries
order by created_at desc limit 100;
```

The website confirms storage. Every minute pg_cron calls ptc_private.deliver_mail() as a top-level procedure.
It commits up to two claims before making HTTP calls (25 seconds per call). Never run that procedure concurrently or inside a transaction.
Interrupted claims enter manual review. FormSubmit retries only a rate-limit rejection. Uncertain responses go to review.
For Resend, missing responses and server errors retry with a stable per-lead idempotency key. Automatic retry delays are 1, 3, 9 and 27 minutes.
The dashboard lets the owner confirm a matching reference found in Gmail. Acceptance does not establish inbox placement.

Check the scheduled job if pending rows accumulate:

```sql
select start_time, status, return_message from cron.job_run_details
where jobid = (select jobid from cron.job where jobname='ptc-enquiry-mail')
order by start_time desc limit 10;
```

After resolving the cause and checking the inbox, requeue one failed notification by replacing the placeholder with its id:

```sql
update ptc_private.enquiries set state='pending', next_attempt=now(), attempts=0, mail_result=null
where id='<uuid>' and state='needs_review';
```

## Owner access

Use First-time owner setup at /leads/ and confirm the email. Allow https://pixeltocloud.com/leads/ in Supabase Auth redirects. Never share the verification URL.
The approved address is the business Gmail account in the owner migration. Keep confirmation enabled for public signups.
Configure the Reset Password email template to include {{ .Token }} for the in-page recovery code.
Sign in at /leads/, open Account security, add the displayed secret to an authenticator, verify the code and test a new session.
Keep the authenticator recovery details in a password manager. Never put credentials in the static website.

The 09:00 IST summary sends counts only when a verified owner exists and there is activity, a due item or a mail problem.
It uses FormSubmit independently of the Resend setting. Check the dashboard directly if the provider is down.
Manual entries do not trigger the website mail worker. CSV files contain private, unencrypted data.
Source labels are browser-reported hints. Revenue is the sum of recorded won amounts for the filtered creation dates.

## Recovery drill

Daily at 01:00 IST the database keeps a private copy of all lead records excluding the temporary network hash.
Copies older than 14 days rotate on the next successful snapshot. Original leads do not expire automatically.
Check the following using SQL Editor with project administrator access.

```sql
select captured_at,jsonb_array_length(records) as leads
from ptc_private.lead_snapshots order by captured_at desc limit 15;

select j.jobname,r.start_time,r.status from cron.job j
join cron.job_run_details r on j.jobid=r.jobid
where j.jobname in ('ptc-daily-snapshot','ptc-daily-summary')
order by r.start_time desc limit 20;
```

To recover one missing lead, verify its identity and that it was not intentionally deleted.
Use the exact timestamp and UUID in a transaction. Confirm the result before committing.

```sql
begin;
select ptc_private.restore_missing('<timestamp>'::timestamptz,'<id>'::uuid);
select id,state,revision from ptc_private.enquiries where id='<id>'::uuid;
rollback; -- rehearse first, then replace rollback with commit for an approved recovery
```

The function refuses to overwrite existing records. Pending emails enter manual review to avoid duplicate sends.
For a privacy deletion, address the primary record, history, email, snapshots and exports, and exclude deleted contacts when recovering.

## Independent backups

The database snapshots share the project failure domain. Download a .ptc file from the dashboard after refreshing,
store it outside the project and test the file with the verify control. It includes all loaded CRM rows and history,
not authentication or job settings. Use openBackup from src/leadBackup.js on a trusted device for offline recovery.
Keep the passphrase separately. Never commit exports.

For automated encrypted offsite copies run npm run backup:leads daily on a trusted private scheduler with Node 22,
a compatible pg_dump, age and AWS CLI on PATH. Configure PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSFILE,
PGSSLMODE=verify-full and PGSSLROOTCERT. Grant only schema usage and read access to the lead table including
an explicit read policy for the dedicated backup role. Set PTC_AGE_RECIPIENT to an age public key and
PTC_BACKUP_BUCKET to a private, versioned bucket with lifecycle rules. Use a write-only workload identity scoped to
private-leads/. Keep the age identity offline. Alert on nonzero exit, missing .complete markers or stale archives.
Never use the public site repository to store database credentials.

Restore only a matching completed archive. Decrypt with age -d -i on a trusted recovery host and pipe into pg_restore
against an isolated empty database containing the ptc_private schema. Compare record counts, UUIDs and revision history.
Do not start notification jobs there. This table-level backup excludes auth and cron. Recreate application functions from
the migrations during a full rebuild. Test before relying on a schedule.


## Current off-site schedule

The separate private lead-recovery repository runs a daily GitHub Actions workflow at 19:43 UTC (01:13 IST).
It exports CRM data only, including history and delivery metadata. It excludes the temporary abuse hash, auth data,
database credentials and scheduled jobs. Supabase encrypts before transfer using the operator's OpenPGP public key.
The runner verifies the transport checksum and uploads a 30-day private artifact. The hourly mail check runs at minute 17.
Check GitHub Actions notifications for failures and confirm that a recent artifact exists. Schedules can run late.

On initial provisioning, generate a passphrase-protected OpenPGP RSA key with a dedicated encryption subkey.
Set LEAD_ARCHIVE_TOKEN to 32 random bytes encoded in hex in the private repository only. Set the singleton
ptc_private.archive_config row to the ASCII-armored public key and the lower-case SHA-256 hex digest of
the exact token text. Rotate both sides together. No plaintext token or decryption key belongs in SQL or Git.

Download the artifact from a successful workflow run, extract leads.gpg and run scripts/verify-recovery.ps1
under the original Windows profile. Keep an additional protected key and passphrase copy in separate secure
offline locations. A DPAPI file alone cannot be recovered on a replacement computer. For disaster recovery use
an isolated database without mail jobs. Restore schema from migrations and import the decrypted records as JSON
via jsonb_populate_recordset(null::ptc_private.enquiries, ...). Review pending deliveries, privacy deletions
and CRM revisions before switching traffic. Do not restore test records as new prospects.

## Optional Resend cutover

Verify pixeltocloud.com as a sender with Resend before enabling it. Use the DNS records assigned by that provider.
Keep existing inbound MX records. Add a sending-only API key limited to that domain as ptc_resend_key in
Supabase Vault. Never expose it in this repository. This selects Resend for newly claimed leads only.
The From address is leads@pixeltocloud.com. Existing retries stay pinned to their provider to avoid duplicates.
Verify both the provider message reference and Gmail placement with a synthetic lead. To revert, remove
the Vault entry and check pending Resend jobs. Never resend an uncertain delivery without checking first.
