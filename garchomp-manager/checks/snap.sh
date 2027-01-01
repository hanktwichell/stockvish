G(){ gh api "repos/hanktwichell/stockvish/contents/$1?ref=main" -H "Accept: application/vnd.github.raw"; }
a=$(G ladder/versions.json | python3 -I -c "import json,sys;v=json.load(sys.stdin);v=v if isinstance(v,list) else v['versions'];print(json.dumps([x for x in v if x.get('kind')=='garchomp'],sort_keys=True))") || exit 1
b=$(G ladder/docs/STATE.md | grep '^| Stockvish Bot') || exit 1
c=$(G versus/elo/elo.json | python3 -I -c "import json,sys;print('ELO',[e for e in json.load(sys.stdin)['engines'] if 'archomp' in e['name']])") || exit 1
printf '%s\n%s\n%s\n' "$a" "$b" "$c"
