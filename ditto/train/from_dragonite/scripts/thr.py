import glob,random,subprocess,os,sys,time
B=sys.argv[1]; pos=[]
for f in glob.glob('/home/user/cache/rand/dump/*.txt'):
    pos+=[l[l.index('position {'):].rstrip('\n') for l in open(f,errors='replace') if 'position {' in l]
for t in sys.argv[2:]:
    env=dict(os.environ,DITTO_NET='/home/user/vgc-engine/ditto/data/net.bin',DITTO_PEOPLE='/home/user/vgc-engine/ditto/data/people.bin')
    p=subprocess.Popen([B],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=env)
    for q in pos*2:
        p.stdin.write(q+f'\ngo movetime 2000 threads {t}\n'); p.stdin.flush(); a=time.time(); l=p.stdout.readline().strip(); m=p.stdout.readline().strip(); p.stdout.readline()
        print(t,'%.2fs'%(time.time()-a),l,m, open(f'/proc/{p.pid}/status').read().split('VmHWM:')[1].split('\n')[0].strip())
    p.stdin.write('quit\n'); p.stdin.close()
