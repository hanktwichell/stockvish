# Plan

The product: an organiser or a site's admin starts one program on their own machine, sends it battles, and reviews
unusual accounts in a private dashboard. The detector itself stays in `app/`; this folder never copies it.

## Order of work

1. **Smallest whole version:** paste replay links, fetch, check in a queue, review in a dashboard with sign-in.
2. **The statistics a product needs** and a single check doesn't: adding up an account's matches, correcting for looking
   at the same account again and again, and saying how many honest players would score as high among everyone checked.
3. **Ways in:** Showdown server plugin, HTTP API with keys, signed webhooks, uploads of saved logs.
4. **People's rights:** retention, deletion, an export for an appeal, a record of who decided what.
5. **Set-up:** one command, Dockerfile, demo with made-up players, guides for non-programmers.
6. **Proof:** a real local Showdown server with bots, timed as a stranger would do it. Results in [TESTING.md](TESTING.md).

The choices and the reasons are in [DESIGN.md](DESIGN.md); what comes next is in [ROADMAP.md](ROADMAP.md).
