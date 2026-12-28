import re,sys
src=sys.argv[1] if len(sys.argv)>1 else 'dist/index.html'; out=sys.argv[2] if len(sys.argv)>2 else 'tests/built.html'
h=open(src,encoding='utf-8').read(); r=open('tests/run.html',encoding='utf-8').read()
stub=re.search(r'<script>\n(const suite.*?)</script>',r,re.S).group(1); run=re.search(r"import '/src/main.tsx'\n(.*?)</script></body>",r,re.S).group(1).replace("'/tests/' + f","'./' + f")
h=h.replace('<head>','<head><script>'+stub+'</script><style>*,*::before,*::after{transition:none!important;animation:none!important}</style>',1); i=h.rindex('</body>'); h=h[:i]+'<script type="module">'+run+'</script>'+h[i:]
open(out,'w',encoding='utf-8').write(h)
