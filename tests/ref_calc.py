"""独立実装（Decimal / math.floor）。JS calc.js と1円単位で照合する。"""
from decimal import Decimal as D, ROUND_FLOOR
import math

def fl(x):
    return int(D(x).to_integral_value(rounding=ROUND_FLOOR))

def salary_income(g):
    g = max(0, int(g))
    if g <= 740999: return 0
    if g < 2191000: return g - 740000
    if g < 2193000: return 1451000
    if g < 2196000: return 1453000
    if g < 2200000: return 1456000
    if g < 3600000: return (g // 4000) * 2800 - 80000
    if g < 6600000: return (g // 4000) * 3200 - 440000
    if g < 8500000: return fl(D(g) * 9 / 10) - 1100000
    return g - 1950000

def tax_on(t):
    income = fl(D(t) * D('0.15'))
    recon = fl(D(income) * D('0.021'))
    res = fl(D(fl(D(t) * D('0.05'))) / 100) * 100
    return income, recon, res

def f1000(x):
    return (x // 1000) * 1000 if x > 0 else 0

def ref(i):
    cf = i.get('continuous_filing', True)
    L = [max(0, i.get('loss_y3', 0)), max(0, i.get('loss_y2', 0)), max(0, i.get('loss_y1', 0))]
    if not cf: L = [0, 0, 0]
    net = i.get('fx_gross_profit', 0) - max(0, i.get('fx_expenses', 0)) + i.get('other_futures_net', 0)
    used = [0, 0, 0]
    rem = net
    if net > 0:
        for k in range(3):
            used[k] = min(rem, L[k]); rem -= used[k]
        taxable = rem
        carry = (L[1] - used[1]) + (L[2] - used[2]); exp3 = L[0] - used[0]
    else:
        taxable = 0; carry = L[1] + L[2] + abs(net); exp3 = L[0]
    t = f1000(taxable)
    inc, rec, res = tax_on(t)
    inc0, rec0, res0 = tax_on(f1000(max(0, net)))
    sal = salary_income(max(0, i.get('salary', 0)))
    before = sal + i.get('other_non_salary', 0) + max(0, net)
    return dict(fx_net=net, used=used, taxable=taxable, income=inc, recon=rec, resident=res,
                total=inc + rec + res, saving=(inc0 + rec0 + res0) - (inc + rec + res),
                carry=carry, exp3=exp3, before=before,
                dep_lost=bool(i.get('is_tax_dependent')) and before > 620000)
