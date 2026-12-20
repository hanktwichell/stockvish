/**
 * The static web build's "server": runs src/api.ts inside a Web Worker so searches never block
 * the page. The page posts {id, method, path, body}; the worker answers {id, status, body}.
 */
import { handleApi, provideRust } from '../src/api.ts';
import { webRust } from './rust-web.ts';

provideRust(webRust);

self.onmessage = async (e: MessageEvent) => {
  const { id, method, path, body } = e.data;
  try {
    const url = new URL(path, 'https://stockvish.local');
    const r = await handleApi(method, url.pathname, url.searchParams, body);
    self.postMessage({ id, status: r.status, body: r.body });
  } catch (err) {
    self.postMessage({ id, status: 500, body: { error: (err as Error).message || String(err) } });
  }
};
