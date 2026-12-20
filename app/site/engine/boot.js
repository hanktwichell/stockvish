/*
 * Static web build only: starts the Engine project's simulator (engine/worker.js + vgc.wasm, built
 * by engine/web/build.js) in this worker. Its bundle expects a CommonJS `module` to exist.
 */
self.module = { exports: {} };
importScripts('worker.js');
