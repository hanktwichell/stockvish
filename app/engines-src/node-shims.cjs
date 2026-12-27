'use strict';
// The bits of Node a harness asks for: the files are the build's (self.PlayHost.file), and the process it starts is the engine's module.
const host = () => self.PlayHost;
const text = f => { const b = host().file(String(f)); if (!b) { const e = new Error(`no file ${f}`); e.code = 'ENOENT'; throw e; } return new TextDecoder().decode(b); };
const none = () => { throw new Error('not in the browser'); };
exports.fs = {existsSync: f => !!host().file(String(f)), readFileSync: text, statSync: f => (text(f), {mtimeMs: 0}), writeFileSync: none, appendFileSync: none, mkdirSync: none, renameSync: none, readdirSync: () => []};
const norm = p => { const out = []; for (const x of p.split('/')) if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); return '/' + out.join('/'); };
exports.path = {join: (...a) => norm(a.join('/')), resolve: (...a) => norm(a.reduce((p, x) => x.startsWith('/') ? x : `${p}/${x}`, '')), dirname: p => norm(p + '/..'), basename: p => p.split('/').pop(), isAbsolute: p => p.startsWith('/')};
exports.child_process = {spawn(cmd, args, {env}) {
  const lines = [], died = [], out = {on(what, f) { if (what === 'line') lines.push(f); return out; }};
  const p = {stdout: out, stderr: {on() {}}, on(what, f) { if (what === 'exit') died.push(f); return p; }, once: (what, f) => p.on(what, f), kill() {}, stdin: {on() {}, end() {},
    write(input) {
      try { for (const line of input.split('\n')) if (line) for (const l of host().line(line, env)) for (const f of lines) f(l); } catch (e) { p.stdin.write = () => {}; for (const f of died) f(1); }
    }}};
  return p;
}};
exports.readline = {createInterface: ({input}) => input};
exports.empty = {};
