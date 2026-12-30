#!/usr/bin/env python3
"""Site tests: data integrity, script reproducibility, estimators, pages, links.
Run from the repository root:  python3 tests/run_tests.py
Needs Python 3, Node, R 4 and Playwright with Chromium. External links are listed, not fetched."""
import csv, functools, hashlib, http.server, json, os, pathlib, re, subprocess, sys, tempfile, threading
ROOT = pathlib.Path(__file__).resolve().parent.parent; os.chdir(ROOT)
bad = []; count = 0
def check(name, ok, info=''):
    global count; count += 1
    if not ok: bad.append(name)
    print(('ok    ' if ok else 'FAIL  ') + name + (f'  [{info}]' if info != '' else ''))
def rows(p): return list(csv.DictReader(open(p, encoding='utf-8')))
f = lambda v: float(v) if v not in ('', 'NA') else None

print('\n== Data')
for l in open('data/SHA256SUMS'):
    h, n = l.split(); check('checksum ' + n, hashlib.sha256(open('data/' + n, 'rb').read()).hexdigest() == h)
b = rows('data/rbi_branches_population_group.csv'); G = ['rural', 'semi_urban', 'urban', 'metropolitan']
check('branch groups sum to printed totals', all(sum(int(r[g]) for g in G) == int(r['total']) for r in b), f'{len(b)} years')
s = rows('data/rbi_state_branches_1969_2001.csv')
for y, t in (('1969', 8262), ('2000', 65556), ('2001', 65800)): check(f'states sum to national total {y}', sum(f(r['branches_' + y]) or 0 for r in s) == t)
REG = {'Northern': 10525, 'North-Eastern': 1885, 'Eastern': 11696, 'Central': 13375, 'Western': 10299, 'Southern': 18020}
check('states sum to regional totals 2001', all(sum(int(r['branches_2001']) for r in s if r['region'] == k) == v for k, v in REG.items()))
w = rows('data/wdi_crosssection_2021.csv')
check('cross-section unique and in range', len({r['iso3'] for r in w}) == 120 and all(0 <= f(r[k]) <= 100 for r in w for k in ('account_female_pct', 'account_male_pct')))
m = rows('data/maddison_2020_ind_chn_gbr.csv'); check('Maddison: no duplicate country-years', len({(r['country'], r['year']) for r in m}) == len(m), len(m))

print('\n== R scripts reproduce the stored results')
keep = {p.name: p.read_bytes() for p in pathlib.Path('results').glob('*.csv')}
for p in sorted(pathlib.Path('scripts').glob('0[1-5]-*.R')):
    r = subprocess.run(['Rscript', str(p)], capture_output=True, text=True); check('runs: ' + p.name, r.returncode == 0, r.stderr.strip()[-120:] if r.returncode else '')
for n, v in keep.items(): check('unchanged: results/' + n, pathlib.Path('results', n).read_bytes() == v)

print('\n== JavaScript estimators against R')
js = r'''const E=require("./assets/econ.js"),fs=require("fs"),d=process.argv[1],w=(n,h,r)=>fs.writeFileSync(d+"/"+n,h+"\n"+r.map(x=>x.join(",")).join("\n")+"\n");
const a=E.simOLS({}),q=E.simDiD({slope:.1}),g=E.simFE({}),e=E.simES({units:100});
w("ols.csv","y,x,w",a.y.map((y,i)=>[y,a.x[i],a.w[i]]));w("did.csv","y,D,P,i",q.rows.map(r=>[r.y,r.D,r.P,r.i]));w("fe.csv","y,x,id",g.y.map((y,i)=>[y,g.x[i],g.id[i]]));w("es.csv","y,D,k,i",e.rows.map(r=>[r.y,r.D,r.k,r.i]));
console.log(JSON.stringify([a.short.b[1],a.short.se[1],a.long.b[1],a.long.se[1],q.est,q.se,g.pooled.b[1],g.within.b[0],e.coef[0].b,e.coef[10].b]))'''
rs = r'''d<-commandArgs(TRUE)[1];r<-function(n)read.csv(file.path(d,n));hc<-function(m){X<-model.matrix(m);e<-resid(m);B<-solve(crossprod(X));sqrt(diag(nrow(X)/(nrow(X)-ncol(X))*B%*%crossprod(X*e)%*%B))}
cl<-function(m,g){X<-model.matrix(m);S<-rowsum(X*resid(m),g);B<-solve(crossprod(X));G<-nrow(S);n<-nrow(X);sqrt(diag(G/(G-1)*(n-1)/(n-ncol(X))*B%*%crossprod(S)%*%B))}
a<-r("ols.csv");s<-lm(y~x,a);l<-lm(y~x+w,a);q<-r("did.csv");m<-lm(y~D*P,q);g<-r("fe.csv");p<-lm(y~x,g);f<-lm(y~x+factor(id),g);e<-r("es.csv")
for(j in setdiff(-5:5,-1))e[[paste0("z",j+5)]]<-e$D*(e$k==j);z<-lm(reformulate(c(paste0("z",setdiff(-5:5,-1)+5),"factor(k)","factor(i)"),"y"),e)
cat(sprintf("%.12f",c(coef(s)[2],hc(s)[2],coef(l)[2],hc(l)[2],coef(m)[4],cl(m,q$i)[4],coef(p)[2],coef(f)[2],coef(z)["z0"],coef(z)["z10"])))'''
with tempfile.TemporaryDirectory() as d:
    A = json.loads(subprocess.run(['node', '-e', js, d], capture_output=True, text=True, check=True).stdout)
    B = [float(x) for x in subprocess.run(['Rscript', '-e', rs, d], capture_output=True, text=True, check=True).stdout.split()]
for n, x, y in zip(['OLS short b', 'OLS short HC1 se', 'OLS long b', 'OLS long HC1 se', 'DiD b', 'DiD clustered se', 'pooled b', 'within b', 'event study k=-5', 'event study k=5'], A, B): check('JS = R: ' + n, abs(x - y) < 1e-8, f'{x:.6f}')

print('\n== Claims in the text match the results')
bench = {r['year']: r for r in rows('results/divergence_benchmarks.csv')}; sh = {r['year']: r for r in rows('results/banking_shares.csv')}
sens = rows('results/women_region_sensitivity.csv'); reg = rows('results/women_regressions.csv'); conv = rows('results/state_convergence.csv')[0]
gap = next(r for r in reg if r['model'].startswith('(4)') and r['term'] == 'gap')
check('India/Britain 75, 48, 31, 9 percent', [round(f(bench[y]['india_uk_pct'])) for y in ('1600', '1700', '1801', '1950')] == [75, 48, 31, 9])
check('rural branch share peaks in 1985 at 59', max((r for r in sh.values() if r['rural_share_pct']), key=lambda r: f(r['rural_share_pct']))['year'] == '1985' and round(f(sh['1985']['rural_share_pct'])) == 59)
check('rural share above half 1982 to 2000 only', [r['year'] for r in b if int(r['rural']) * 2 > int(r['total'])] == [str(y) for y in range(1982, 2001)])
check('rural credit share 24.4 in 1990, 9.6 in 2026', (sh['1990']['rural_share_credit_pct'], sh['2026']['rural_share_credit_pct']) == ('24.4', '9.6'))
check('state dispersion 1.08 to 0.44, rank 0.79', [round(f(conv[k]), 2) for k in ('sd_log_1969', 'sd_log_2001', 'rank_correlation')] == [1.08, .44, .79])
check('gap coefficient -0.602, restricted -0.075 (-0.576, 0.426)', [f(gap['estimate'])] + [f(sens[1][k]) for k in ('estimate', 'ci_low', 'ci_high')] == [-.602, -.075, -.576, .426])

print('\n== Pages')
pages = sorted(p.name for p in ROOT.glob('*.html')); html = {p: open(p, encoding='utf-8').read() for p in pages}; ext = set()
for p, t in html.items():
    ids = re.findall(r'\bid="([^"]+)"', re.sub(r'<script>.*?</script>', '', t, flags=re.S)); check(p + ': unique ids', len(ids) == len(set(ids)))
    miss = []
    for u in re.findall(r'(?:href|src)="([^"]*)"', re.sub(r'<script>.*?</script>', '', t, flags=re.S)):
        if u.startswith('http'): ext.add(u.replace('&amp;', '&')); continue
        if u.startswith('mailto:'): continue
        a, _, h = u.partition('#'); a = a or p
        if not (ROOT / a).exists() or (h and h != 'top' and a in html and f'id="{h}"' not in html[a]): miss.append(u)
    check(p + ': internal links resolve', not miss, miss or '')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_port}/'
from playwright.sync_api import sync_playwright
shots = os.environ.get('SHOTS')
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for W in (360, 1280):
        ctx = br.new_context(viewport={'width': W, 'height': 900}, accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())
        for p in pages:
            pg = ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
            pg.on('console', lambda c: err.append(c.text) if c.type == 'error' and 'ERR_FAILED' not in c.text else None)
            pg.goto(base + p); pg.wait_for_timeout(700)
            check(f'{p} @{W}: no script errors', not err, err or '')
            check(f'{p} @{W}: no sideways scroll', pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), pg.evaluate('document.documentElement.scrollWidth'))
            empty = pg.evaluate("[...document.querySelectorAll('.chartbox')].filter(e=>!e.querySelector('svg path,svg circle')).map(e=>e.id)"); check(f'{p} @{W}: charts drawn', not empty and not pg.evaluate("/NaN|undefined/.test(document.querySelector('main').innerHTML.replace(/<script[^]*?<\\/script>/g,''))"), empty or pg.locator('.chartbox').count())
            if W == 1280:
                un = pg.evaluate("[...document.querySelectorAll('input,select,button,a,svg[role=img]')].filter(e=>!(e.getAttribute('aria-label')||e.textContent.trim()||e.closest('label')?.textContent.trim()||(e.id&&document.querySelector('label[for='+e.id+']')))).length"); check(p + ': controls and charts have names', un == 0, un)
                check(p + ': one h1 or original h2 heading, lang and main', pg.evaluate("document.documentElement.lang==='en'&&!!document.querySelector('main')&&document.querySelectorAll('h1').length<=1"))
            if shots: pg.screenshot(path=f'{shots}/{p[:-5]}-{W}.png', full_page=True)
            pg.close()
        ctx.close()
    ctx = br.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True); pg = ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    H = lambda sel: pg.inner_html(sel)
    for p in pages:
        if p == 'findex.html': continue
        pg.goto(base + p); pg.wait_for_timeout(400)
        for i in pg.evaluate("[...document.querySelectorAll('main select')].map(s=>s.id)"):
            for v in pg.evaluate("i=>[...document.getElementById(i).options].map(o=>o.value)", i): pg.select_option('#' + i, v); pg.wait_for_timeout(15)
        for i in pg.evaluate("[...document.querySelectorAll('main input[type=range]')].map(s=>s.id)"):
            for e in ('min', 'max'): pg.evaluate("([i,e])=>{const x=document.getElementById(i);x.value=x[e];x.dispatchEvent(new Event('input',{bubbles:true}))}", [i, e]); pg.wait_for_timeout(90)
        check(p + ': survives every option and slider extreme', not err and 'NaN' not in H('main'), err or ''); err.clear()
    pg.goto(base + 'research.html?status=prop'); check('project filter from URL', pg.locator('.card:visible').count() == 6)
    pg.select_option('#fs', ''); pg.select_option('#ft', 'gender'); check('project filter by theme', pg.locator('.card:visible').count() == 7, pg.locator('.card:visible').count())
    pg.goto(base + 'library.html'); pg.fill('#q', 'iyer'); check('bibliography search', pg.locator('.bib[data-t]:visible').count() == 2, pg.locator('.bib[data-t]:visible').count())
    pg.goto(base + 'atlas.html'); pg.wait_for_timeout(300); a = H('#tiles'); pg.click('#y01'); check('state map toggles year', a != H('#tiles') and pg.locator('.tile').count() == 35)
    pg.goto(base + 'great-divergence.html'); pg.wait_for_timeout(300); pg.keyboard.press('Tab'); check('skip link is first in tab order', pg.evaluate("document.activeElement.className") == 'skip')
    pg.focus('#gdp svg'); pg.keyboard.press('ArrowLeft'); check('chart readable by keyboard', 'India' in pg.inner_text('#gdp .tip'), pg.inner_text('#gdp .tip')[:40].replace('\n', ' '))
    with pg.expect_download() as d: pg.click('#dl')
    check('chart CSV download', open(d.value.path()).readline().strip() == 'country,year,level')
    # Findex explorer with a simulated API, then with the API down
    fake = lambda r: r.fulfill(json=[{}, [{'date': '2021', 'value': 50 if '.FE.' in r.request.url else 60}, {'date': '2017', 'value': 40 if '.FE.' in r.request.url else 55}, {'date': '2010', 'value': None}]])
    ctx.route('https://api.worldbank.org/**', fake); pg.goto(base + 'findex.html'); pg.wait_for_function("document.querySelectorAll('#rows tr').length==2"); check('Findex explorer handles API data', '10.00' in H('#rows'))
    for q in ('divergence', 'agency', 'banking'): pg.goto(base + q + '.html'); pg.wait_for_function("document.querySelectorAll('#rows tr').length>0"); check(q + '.html handles API data', 'reported observations' in pg.inner_text('#status') and 'NaN' not in H('#plot'))
    ctx.unroute('https://api.worldbank.org/**'); ctx.route('https://api.worldbank.org/**', lambda r: r.abort()); pg.goto(base + 'findex.html'); pg.wait_for_function("document.querySelectorAll('#rows tr').length==5"); check('Findex explorer falls back to stored India series', 'stored copy' in pg.inner_text('#status'))
    br.close()
if '--links' in sys.argv: print('\n'.join(sorted(ext)))
print(f'\n{count - len(bad)} of {count} checks passed; {len(ext)} external links not fetched here (use --links to list).'); [print('FAILED', x) for x in bad]; sys.exit(bool(bad))
