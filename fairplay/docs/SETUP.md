# Setting it up

## 1. Start it

Install [Node](https://nodejs.org) (the "LTS" download, 22.18 or newer) and [Git](https://git-scm.com). Open a terminal and type:

```bash
git clone --depth 1 https://github.com/hanktwichell/stockvish.git
cd stockvish/fairplay
npm start
```

The first start installs the detector. That takes about two minutes, once.

Then the terminal shows a link. Open it and choose your name and a password: you are the admin. There is no default
password, and only whoever sees that terminal can create the first account.

**With Docker instead** (nothing else to install):

```bash
git clone --depth 1 https://github.com/hanktwichell/stockvish.git
cd stockvish
docker compose -f fairplay/compose.yml up
```

## 2. Add battles

**A tournament.** Click **Add battles** and paste anything that has the replay links in it: a list, a spreadsheet, a
bracket's chat. If people signed up under other names than on Showdown, add a list of "registered name, Showdown name". Saved
replay files work too, but anyone can edit a file, so ask for the link before you rely on one.

**A Showdown server:** [SHOWDOWN.md](SHOWDOWN.md). **Another app:** [API.md](API.md).

Add every game of every match you have. One match is almost never enough to tell anything.

A match takes about 40 seconds to check, and a computer with four cores checks two at a time: 50 matches are done in under 20 minutes. Downloads from Showdown's replay site go one a second.

## 3. Invite your reviewers

**Settings → Reviewers.** Each person gets a link that works once. Use one account per person, because decisions are recorded
under their name. Give them [REVIEWING.md](REVIEWING.md).

If they aren't on the same computer, do step 4 first.

## 4. Let others reach it

At first only the computer it runs on can open it. To use it from elsewhere, put a web server with HTTPS in front. With
[Caddy](https://caddyserver.com) that is one file, `Caddyfile`:

```
fairplay.example.org {
    reverse_proxy localhost:4010
}
```

Then start it with its address, so that the links it makes are right:

```bash
FAIRPLAY_URL=https://fairplay.example.org npm start
```

Don't open port 4010 to the internet without HTTPS: passwords would travel in the open.

## 5. Tell your players

Say in your rules that battles are checked, who sees the results, how long they are kept and how to appeal. You hold data
about people, so your country's privacy law probably applies to you. What this program does to help:

- **Little is kept.** Chat, ratings and avatars are never stored.
- **It is deleted after 90 days.** Change that under **Settings**. Open cases stay until they are closed.
- **Deletion.** An admin can delete a player on the player's page. Their name is also taken out of battles that others played against them.
- **Appeals.** "Record as a page" on a player's page has every judged turn, the method, its error rates and your decision.

## Good to know

| | |
|---|---|
| Your data | One folder, `fairplay/data`. Back it up like anything private; delete it and everything is gone. |
| Lost password | Another admin can make a new-password link in Settings. Or on the computer itself: `npm run new-password -- "Your Name"` |
| Another port | `npm start -- --port 4020` |
| How fast | Half the processor's cores are used. `FAIRPLAY_CHECKERS=1 npm start` uses fewer, a higher number more. Each needs about 1 GB of memory. |
| Update | `git pull`, then start again. If the detector changed, everything that is still there is checked again by itself. |
| What it connects to | Showdown's replay site, for links you add; Smogon's usage statistics, once per regulation; your webhooks. Nothing else. |
