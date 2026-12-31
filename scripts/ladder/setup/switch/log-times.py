# after the build: the client's own line on each game also says the slowest move and preview (nothing else changes)
H='/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-test/g3/engine/harness/'
p=H+'engine_player.js';s=open(p).read();a="    stats.slowest = Math.max(stats.slowest, Date.now() - t0);\n";assert s.count(a)==1
s=s.replace(a,a+"    { const k = pv ? 'slowPreview' : 'slowMove'; stats[k] = Math.max(stats[k] || 0, Date.now() - t0); }\n");open(p,'w').write(s)
p=H+'ladder.js';s=open(p).read();a="crashes ${st.crashes}`);";assert s.count(a)==1
s=s.replace(a,"crashes ${st.crashes}, slowest move ${st.slowMove || 0} ms, slowest preview ${st.slowPreview || 0} ms`);");open(p,'w').write(s)
