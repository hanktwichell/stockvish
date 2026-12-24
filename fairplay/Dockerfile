# Build from the project's top folder, because the detector lives in app/:  docker compose -f fairplay/compose.yml up
FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /stockvish/app
COPY app/package.json app/package-lock.json ./
COPY app/scripts/build-showdown.mjs scripts/
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim
WORKDIR /stockvish
COPY --from=build /stockvish/app/node_modules app/node_modules
COPY app/package.json app/
COPY app/src app/src
COPY app/scripts/rust-host.cjs app/scripts/
COPY app/site/engine app/site/engine
COPY app/web/brand.css app/web/
COPY app/web/fonts app/web/fonts
COPY app/web/img app/web/img
COPY fairplay/package.json fairplay/
COPY fairplay/src fairplay/src
COPY fairplay/web fairplay/web
COPY fairplay/demo fairplay/demo
RUN mkdir /data && chown node:node /data
USER node
# Inside the container it must listen on every address; compose.yml opens it to this computer only.
ENV HOST=0.0.0.0 FAIRPLAY_DATA=/data NODE_ENV=production
VOLUME /data
EXPOSE 4010
WORKDIR /stockvish/fairplay
CMD ["node", "src/start.mjs"]
