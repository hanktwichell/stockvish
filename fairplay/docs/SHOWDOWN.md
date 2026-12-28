# On a Pokémon Showdown server

Finished battles go to Fair Play by themselves. You need a running Fair Play ([SETUP.md](SETUP.md)) and access to your server's files.

1. In Fair Play: **Settings → Keys for other programs**. Type a name, leave "Send only", click **Make a key** and copy it.
2. Copy [`showdown/stockvish-fairplay.ts`](../showdown/stockvish-fairplay.ts) into `server/chat-plugins/` of your Showdown server.
3. Add this to the end of `config/config.js`, with your key:

   ```js
   exports.stockvishfairplay = {url: 'http://localhost:4010', key: 'sfp_...'};
   ```

   If Fair Play runs on another computer, use its https address.
4. Restart the Showdown server.
5. As an administrator (`~`), type `/fairplay` in any chat. After a battle it shows "Sent: 1".

## What it sends

- Only battles in VGC formats of Pokémon Champions with **open team sheets**. Best-of-three formats always have them. In a single battle both players have to agree. Everything else isn't sent, because the check was never measured on it.
- What spectators see, nothing that only one player could see. Chat is in that log, but Fair Play drops it before storing anything.
- For a best of three, which games belong together. The match is checked when it's over.

To limit it to some formats, list them: `{url, key, formats: ['gen9championsvgc2026regmdbo3']}`.

If Fair Play is off, the plugin tries again for about seven hours. Battles waiting then are lost if you restart the Showdown server.

The plugin file is under the MIT licence, like Showdown itself, so your server's own code stays yours to share or not. Fair Play, the program it sends to, is AGPL.

It never tells players anything and never acts on anyone. Please don't make it: see [REVIEWING.md](REVIEWING.md).
