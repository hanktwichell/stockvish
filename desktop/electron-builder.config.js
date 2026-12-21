// Installers: https://www.electron.build. Run through  npm run dist  (after npm run build:engine).
//
// Signing is off until the credentials are there (README.md, "Signing"): set them in the environment and the same
// command signs and notarizes.
// The workflow passes secrets that don't exist as empty strings, and electron-builder takes an empty CSC_LINK for a path.
for (const k of ['CSC_LINK', 'CSC_KEY_PASSWORD', 'APPLE_ID', 'APPLE_APP_SPECIFIC_PASSWORD', 'APPLE_TEAM_ID']) if (!process.env[k]) delete process.env[k];
const signedMac = !!(process.env.CSC_LINK || process.env.CSC_NAME);

export default {
  appId: 'io.github.hanktwichell.stockvish',
  productName: 'Stockvish',
  copyright: 'Stockvish. Pokémon is a trademark of Nintendo; not affiliated.',
  directories: { output: 'release' },
  artifactName: 'Stockvish-${version}-${os}-${arch}.${ext}',
  icon: '../app/web/img/icon-1024.png',
  files: ['package.json', 'src/main/**', 'src/windows/**', 'src/engine/service.js', 'src/engine/position.js'],
  extraResources: [
    { from: 'build/payload', to: 'payload', filter: ['**/*'] },
    { from: 'build/bin/${arch}', to: 'payload/bin' },
  ],
  electronLanguages: ['en', 'en-US'],
  // The app's server and the WebAssembly fallback run in Electron as plain Node, so runAsNode stays on.
  electronFuses: { runAsNode: true, enableNodeOptionsEnvironmentVariable: false, onlyLoadAppFromAsar: true },
  fileAssociations: [{ ext: 'stockvish', name: 'Stockvish position', role: 'Editor', mimeType: 'application/x-stockvish' }],
  protocols: [{ name: 'Stockvish link', schemes: ['stockvish'] }],
  mac: {
    category: 'public.app-category.games',
    target: ['dmg', 'zip'], // auto-update needs the zip
    // '-' signs for this computer only: Apple silicon refuses to run an app with no signature at all.
    identity: signedMac ? undefined : '-',
    hardenedRuntime: signedMac,
    notarize: !!(signedMac && process.env.APPLE_TEAM_ID),
  },
  win: { target: ['nsis'] },
  nsis: { oneClick: false, allowToChangeInstallationDirectory: true, perMachine: false },
  linux: { syncDesktopName: true, target: ['AppImage', 'deb'], category: 'Game', synopsis: 'Pokémon VGC engine', maintainer: 'Stockvish <noreply@github.com>' },
  // A plain folder of files: the workflow (ci/desktop.yml) keeps the newest build in the release "desktop-latest".
  publish: { provider: 'generic', url: 'https://github.com/hanktwichell/stockvish/releases/download/desktop-latest' },
};
