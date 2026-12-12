import json, random, subprocess, sys, os, tempfile
sys.dont_write_bytecode = True
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from ref_calc import ref

fixed = [
 dict(name='T01', i=dict(salary=5000000, fx_gross_profit=950000), exp=dict(income=142500, recon=2992, resident=47500, total=192992)),
 dict(name='T03', i=dict(fx_gross_profit=700000, loss_y3=500000, loss_y2=400000, loss_y1=200000), exp=dict(taxable=0, saving=142205, carry=400000)),
 dict(name='T04', i=dict(salary=1000000, fx_gross_profit=400000, loss_y1=500000, is_tax_dependent=True), exp=dict(total=0, before=660000, dep_lost=True)),
 dict(name='T06', i=dict(fx_gross_profit=900), exp=dict(total=0)),
 dict(name='T05a', i=dict(fx_gross_profit=300000, loss_y3=200000, continuous_filing=False), exp=dict(taxable=300000, total=60945)),
 dict(name='T05b', i=dict(fx_gross_profit=-380000, loss_y3=200000, loss_y2=100000, loss_y1=0), exp=dict(carry=480000, exp3=200000)),
]
rnd = random.Random(20261210)
cases = [c['i'] for c in fixed]
for _ in range(1500):
    cases.append(dict(salary=rnd.choice([0, rnd.randint(0, 12000000)]), other_non_salary=rnd.choice([0, rnd.randint(-100000, 900000)]),
        fx_gross_profit=rnd.randint(-3000000, 5000000), fx_expenses=rnd.randint(0, 400000), other_futures_net=rnd.choice([0, rnd.randint(-500000, 500000)]),
        loss_y3=rnd.choice([0, rnd.randint(0, 2000000)]), loss_y2=rnd.choice([0, rnd.randint(0, 2000000)]), loss_y1=rnd.choice([0, rnd.randint(0, 2000000)]),
        continuous_filing=rnd.random() > 0.2, is_tax_dependent=rnd.random() > 0.5))
# boundaries
for p in (0, 999, 1000, 1001, 999999, 1000000, 200000, 200001, 5000001):
    cases.append(dict(fx_gross_profit=p))
for s in (740999, 741000, 1360000, 1360001, 2190999, 2191000, 2193000, 2196000, 2200000, 3599999, 3600000, 6599999, 6600000, 8499999, 8500000):
    cases.append(dict(salary=s, is_tax_dependent=True, fx_gross_profit=100000))
tmp = os.path.join(tempfile.gettempdir(), 'bl109_cases.json')
json.dump(cases, open(tmp, 'w'))
res = json.loads(subprocess.check_output(['node', os.path.join(here, 'run_cases.js'), tmp]))
fail = 0
keymap = {'taxable': 'taxable', 'income': 'income', 'recon': 'recon', 'resident': 'resident', 'total': 'total', 'saving': 'saving', 'carry': 'carry', 'exp3': 'exp3', 'before': 'before', 'dep_lost': 'dep_lost', 'fx_net': 'fx_net'}
for idx, (c, j) in enumerate(zip(cases, res)):
    r = ref(c)
    for k in keymap:
        if r[k] != j[k]:
            fail += 1; print('MISMATCH', idx, k, c, 'py', r[k], 'js', j[k])
    if r['used'] != j['used']:
        fail += 1; print('MISMATCH used', idx, c)
for k, f in enumerate(fixed):
    for key, v in f['exp'].items():
        got = res[k][key]
        if got != v:
            fail += 1; print('FIXED FAIL', f['name'], key, 'expected', v, 'got', got)
print('cases=%d fixed=%d FAIL=%d' % (len(cases), len(fixed), fail))
print('PASS' if fail == 0 else 'FAIL')
sys.exit(0 if fail == 0 else 1)
