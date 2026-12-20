// Just enough of node:path for Showdown's dex loader in the browser (POSIX paths only).
function normalize(p) {
  const abs = p.startsWith('/');
  const out = [];
  for (const part of p.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop(); else out.push(part);
  }
  return (abs ? '/' : '') + out.join('/');
}
export function resolve(...parts) {
  let p = '';
  for (const part of parts) p = part.startsWith('/') ? part : p + '/' + part;
  return normalize(p.startsWith('/') ? p : '/' + p);
}
export function join(...parts) { return normalize(parts.join('/')); }
export function dirname(p) { return normalize(p).replace(/\/[^/]*$/, '') || '/'; }
export function basename(p, ext) { const b = normalize(p).split('/').pop() || ''; return ext && b.endsWith(ext) ? b.slice(0, -ext.length) : b; }
export function extname(p) { const m = /\.[^./]*$/.exec(basename(p)); return m ? m[0] : ''; }
export const sep = '/';
export { normalize };
export default { resolve, join, dirname, basename, extname, normalize, sep };
