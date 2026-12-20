# Private website enquiries

The production migration is already applied. The SQL file is a consolidated baseline for a new project. Use a project owner account in Supabase SQL Editor. Never put a service key in the website.

Review recent submissions and any notifications requiring attention:

```sql
select id, created_at, page, state, attempts, next_attempt, last_status, fields
from ptc_private.enquiries
order by created_at desc limit 100;
```

The website confirms storage. Each minute the worker picks up to six pending records, with retry delays of 1, 3, 9 and 27 minutes. After five failed attempts, a record stays in needs_review. Accepted means FormSubmit acknowledged the request. Check Gmail by the UUID in the message body before retrying an uncertain delivery. A timeout after provider acceptance can produce duplicate mail.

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

Keep access limited to authorized staff. Review retention and backups separately. Synthetic production tests use the PTCDB7284 prefix.
