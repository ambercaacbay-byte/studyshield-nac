# StudyShield NAC — Two-Page Live Architecture

## Structure
- `index.html` (`https://your-site.netlify.app/`) — Pure student-facing **HTTP 403 Network Policy Restriction** intercept page with the Academic Exception Ticket form. No admin tabs are exposed to students.
- `admin.html` (`https://your-site.netlify.app/admin`) — PIN-protected **Network Operations Admin Console** (`PIN: 1234`) & 10-URL Compliance Verification Suite.
- `config.js` — Single shared file where you paste your Supabase URL and Anon Key once for both pages.
- `netlify/functions/policy.js` — Serverless NextDNS API bridge that moves domains between Denylist and Allowlist when you click Approve.
- `supabase_setup.sql` — SQL setup script for Supabase.
