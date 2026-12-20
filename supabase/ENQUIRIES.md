# Private website enquiries

The production migration is already applied. The SQL file is a consolidated baseline for a new project. Use a project owner account in Supabase SQL Editor. Never put a service key in the website.

Review recent submissions and any notifications requiring attention:

```sql
select id, created_at, page, state, attempts, next_attempt, last_status, fields
from ptc_private.enquiries
order by created_at desc limit 100;
```

The website confirms storage. Each minute the worker picks up to three pending records with a 16-second timeout per request, with retry delays of 1, 3, 9 and 27 minutes. After five failed attempts, a record stays in needs_review. Accepted means FormSubmit acknowledged the request. Check Gmail by the UUID in the message body before retrying an uncertain delivery. A timeout after provider acceptance can produce duplicate mail.

Check the scheduled job if pending rows accumulate:

```sql
select start_time, status, return_message from cron.job_run_details
where jobid = (select jobid from cron.job where jobname='ptc-enquiry-mail')
order by start_time desc limit 10;
```

After resolving the cause and checking the inbox, requeue one failed notification by replacing the placeholder with its id:

```sql
update ptc_private.enquiries set state='pending', next_attempt=now(), attempts=0
where id='<uuid>' and state='needs_review';
```

## Owner access

Use Authentication → Users in the Supabase project to create the verified site owner with a unique password.
The approved address is the business Gmail account in the owner migration. Keep confirmation enabled for public signups.
Configure the Reset Password email template to include {{ .Token }} for the in-page recovery code.
Sign in at /leads/, open Account security, add the displayed secret to an authenticator, verify the code and test a new session.
Keep the authenticator recovery details in a password manager. Never put credentials in the static website.

The 09:00 IST summary sends counts only when a verified owner exists and there is activity, a due item or a mail problem.
It uses the same mail provider as lead alerts. Check the dashboard directly if the provider is down.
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
