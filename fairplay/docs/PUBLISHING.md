# Publishing the Docker image

For the owner of the repository. The image goes to GitHub's own registry, as `ghcr.io/hanktwichell/stockvish-fairplay`. It costs nothing for a
public image, and your GitHub account is enough.

## Before the first time

**Choose a licence for the project.** The repository has none, so strictly speaking nobody else may use it, image or not. On GitHub: **Add file →
Create new file**, name it `LICENSE`, and **Choose a license template** appears.

## Publish

1. On GitHub, open the repository's **Actions** tab and pick **Publish the Fair Play image** on the left.
2. **Run workflow**, on `main`. It builds and tries the image on a PC and an ARM machine, and publishes it only if everything passes.
3. The first time only: the image may start out private. Open your profile → **Packages** → **stockvish-fairplay** → **Package settings** →
   **Change visibility** → **Public**. GitHub doesn't let you make it private again.

Then tell the Fair Play agent, so that the set-up guide starts with the image. What an organiser will type:

```bash
docker run -d --name fairplay --restart unless-stopped -p 127.0.0.1:4010:4010 -v fairplay:/data ghcr.io/hanktwichell/stockvish-fairplay
docker logs fairplay
```

The second line shows the set-up link. No Git, no Node.

## A new version

Raise `version` in `fairplay/package.json`, have it merged, run the workflow again. A published number is never overwritten.
Organisers update with `docker pull ghcr.io/hanktwichell/stockvish-fairplay`, `docker rm -f fairplay` and the first command again. Their data stays in the volume `fairplay`.

## What is in it

Node, Showdown's simulator, the detector with its engine, this service and the demo's made-up players. No keys and no player data. It runs as an ordinary user.
