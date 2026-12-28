# Stockvish Fair Play as an image. Build from the project's top folder, because the detector lives in app/:
#   docker build -f fairplay/Dockerfile -t stockvish-fairplay .
# Everything is prepared on the machine that builds; the image itself only gets files. So it also builds for ARM on a PC.
FROM --platform=$BUILDPLATFORM node:22-bookworm AS build
ARG TARGETARCH
WORKDIR /build/app
COPY app/package.json app/package-lock.json ./
COPY app/scripts/build-showdown.mjs scripts/
RUN npm ci --omit=dev --no-audit --no-fund
# Only what the service opens: Showdown's simulator and the loader for TypeScript. The rest belongs to Showdown's server.
WORKDIR /out/app/node_modules
RUN set -e; from=/build/app/node_modules; \
    mkdir pokemon-showdown; cp -r $from/pokemon-showdown/dist $from/pokemon-showdown/package.json $from/pokemon-showdown/LICENSE pokemon-showdown/; \
    rm -rf pokemon-showdown/dist/server pokemon-showdown/dist/tools; find pokemon-showdown -name '*.map' -delete; \
    cp -r $from/ts-chacha20 $from/sql-template-strings .; \
    mkdir /tsx; cd /tsx; esbuild=$(node -p "require(require.resolve('esbuild/package.json', { paths: ['$from/tsx'] })).version"); \
    npm install --ignore-scripts --no-audit --no-fund --os=linux --cpu=$([ "$TARGETARCH" = amd64 ] && echo x64 || echo "$TARGETARCH") tsx@$(node -p "require('$from/tsx/package.json').version") esbuild@$esbuild; \
    cp -r node_modules/. /out/app/node_modules/; mkdir /out/data

FROM node:22-bookworm-slim
LABEL org.opencontainers.image.source="https://github.com/hanktwichell/stockvish" \
      org.opencontainers.image.title="Stockvish Fair Play" \
      org.opencontainers.image.description="Fair play review for Pokémon VGC tournaments and battle sites. A flag is a reason for a person to look, never a verdict." \
      org.opencontainers.image.licenses="AGPL-3.0-only AND MIT" \
      org.opencontainers.image.documentation="https://github.com/hanktwichell/stockvish/blob/main/fairplay/README.md"
WORKDIR /stockvish
COPY --from=build /out/app/node_modules app/node_modules
COPY --from=build --chown=node:node /out/data /data
COPY app/package.json app/
COPY app/src app/src
COPY app/scripts/rust-host.cjs app/scripts/
COPY app/site/engine app/site/engine
COPY app/web/brand.css app/web/
COPY app/web/fonts app/web/fonts
COPY app/web/img/dracovish.png app/web/img/icon-32.png app/web/img/
COPY fairplay/package.json fairplay/README.md fairplay/
COPY LICENSE ./
COPY fairplay/src fairplay/src
COPY fairplay/web fairplay/web
COPY fairplay/demo fairplay/demo
COPY fairplay/showdown fairplay/showdown
USER node
# Inside the container it must listen on every address; what others can reach is decided by how the port is opened.
ENV HOST=0.0.0.0 FAIRPLAY_DATA=/data NODE_ENV=production
VOLUME /data
EXPOSE 4010
WORKDIR /stockvish/fairplay
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:4010/api/state').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "src/start.mjs"]
