# The API

For apps and sites that aren't Showdown servers. JSON in, JSON out. Make a key under **Settings → Keys for other programs** and send it with every request:

```
Authorization: Bearer sfp_...
```

"Send only" keys can use the first two calls. Keep keys on your server, never in an app or a page people download.

## Send a battle

```bash
curl https://fairplay.example.org/api/v1/battles \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"id": "battle-123", "match": "match-45", "log": "|player|p1|Ann|..."}'
```

| Field | |
|---|---|
| `log` | Required. The battle in [Showdown's protocol](https://github.com/smogon/pokemon-showdown/blob/master/sim/SIM-PROTOCOL.md), as spectators see it, with `\|showteam\|` lines for both open team sheets. Up to 2 MB. |
| `id` | Your number for the battle. Sending the same one twice is safe. |
| `match` | The same for all games of a match. Without it, games of the same two people with the same teams within 3 hours count as one. |
| `last` | `true` with a match's last game: it's checked at once. Otherwise when somebody has won twice, or after an hour. |
| `format` | Showdown's format id, if the log's `\|tier\|` line doesn't say it. |
| `event` | A name to show next to the match. |

The answer has a `state`:

- `queued`: it will be checked (202).
- `known`: it's here already (200).
- `not checked`: the check doesn't cover it, and `why` (202). **Never show this as "clean".**

Errors have an `error` in words. 400 and 413 mean that the battle can't be read, so don't send it again. On 401, 5xx or no answer, try again later.

Names are what tells accounts apart (letters and digits only, as on Showdown). If yours can change their names, put a fixed id in the log instead.

## Is it working?

`GET /api/v1/status` → `{"ready": true, "detector": "...", "formats": [...], "queue": {"waiting": 3, "checking": 1}}`

## Results and deletion

Reading needs a key that may read results, deleting one that may also delete players.

`GET /api/v1/accounts/ann` →

```json
{"account": "ann", "name": "Ann", "matches": 6, "turns_judged": 74, "score": 0.41, "corrected_score": 0.77,
 "one_in": 4.5, "enough_turns": true, "status": "no case", "note": "..."}
```

`corrected_score` is the one to use: it allows for the account having been checked again and again. A usual strong player is
at 0; from 2.33 a person should look. 404 means not checked, which isn't the same as nothing unusual.

`DELETE /api/v1/accounts/ann` deletes a player for good, for example when they close their account with you.

## Webhooks

Add an address under **Settings → Tell another program**. It gets a POST when an account comes up for review
(`account.to_review`), when a case is closed (`case.closed`), and from the test button (`test`):

```json
{"type": "account.to_review", "at": "2026-12-24T12:00:00.000Z", "account": "ann", "score": 2.41, "one_in": 36,
 "matches": 6, "status": "new", "note": "..."}
```

Check the signature before you believe it. The header `Stockvish-Signature: t=TIME,v1=HEX` has the HMAC-SHA256 of
`TIME.BODY` under the secret you got when you added the address:

```js
import { createHmac, timingSafeEqual } from 'node:crypto';
function genuine(header, body, secret) {   // body: the raw text, before parsing
  const [, t, v1] = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header) || [];
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  return timingSafeEqual(Buffer.from(v1, 'hex'), createHmac('sha256', secret).update(`${t}.${body}`).digest());
}
```

Answer with any 2xx. Otherwise it comes again after 1, 5, 25, 125 and 625 minutes.

## Please

Don't ban, restrict or label anybody because of a score or a webhook. Honest players score this high too, and with enough players it's certain that some do.
