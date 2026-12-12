'use strict';
(function (root) {
  function n(v) { v = Number(v); return isFinite(v) ? Math.round(v) : 0; }
  function nn(v) { return Math.max(0, n(v)); }
  // 令和8年分 給与所得（設計書 §5-4 / bl110 §6-1 準拠）。参考目安。
  function salaryIncome(g) {
    g = nn(g);
    if (g <= 740999) return 0;
    if (g < 2191000) return g - 740000;
    if (g < 2193000) return 1451000;
    if (g < 2196000) return 1453000;
    if (g < 2200000) return 1456000;
    if (g < 3600000) return Math.floor(g / 4000) * 2800 - 80000;
    if (g < 6600000) return Math.floor(g / 4000) * 3200 - 440000;
    if (g < 8500000) return Math.floor(g * 9 / 10) - 1100000;
    return g - 1950000;
  }
  function taxOn(taxable1000) {
    var t = taxable1000;
    var income = Math.floor(t * 15 / 100);
    var recon = Math.floor(income * 21 / 1000);
    var resident = Math.floor(Math.floor(t * 5 / 100) / 100) * 100;
    return { income: income, recon: recon, national: income + recon, resident: resident, total: income + recon + resident };
  }
  function floor1000(x) { return x > 0 ? Math.floor(x / 1000) * 1000 : 0; }
  function calc(inp) {
    var i = {
      employment: inp.employment || 'salary1',
      salary: nn(inp.salary), other_non_salary: n(inp.other_non_salary),
      refund_filing: !!inp.refund_filing, is_tax_dependent: !!inp.is_tax_dependent, kokuho: !!inp.kokuho,
      fx_gross_profit: n(inp.fx_gross_profit), fx_expenses: nn(inp.fx_expenses), other_futures_net: n(inp.other_futures_net),
      overseas_fx: n(inp.overseas_fx),
      loss_y3: nn(inp.loss_y3), loss_y2: nn(inp.loss_y2), loss_y1: nn(inp.loss_y1),
      continuous_filing: inp.continuous_filing !== false
    };
    var cf = i.continuous_filing;
    var e3 = cf ? i.loss_y3 : 0, e2 = cf ? i.loss_y2 : 0, e1 = cf ? i.loss_y1 : 0;
    var fxNet = i.fx_gross_profit - i.fx_expenses + i.other_futures_net;
    var u3 = 0, u2 = 0, u1 = 0, taxableRaw, carryNext, exp3 = 0;
    if (fxNet > 0) {
      u3 = Math.min(fxNet, e3); var r1 = fxNet - u3;
      u2 = Math.min(r1, e2); var r2 = r1 - u2;
      u1 = Math.min(r2, e1);
      taxableRaw = fxNet - (u3 + u2 + u1);
      exp3 = e3 - u3;
      carryNext = (e2 - u2) + (e1 - u1);
    } else {
      taxableRaw = 0; exp3 = e3;
      carryNext = e2 + e1 + Math.abs(fxNet);
    }
    var t1000 = floor1000(taxableRaw);
    var tax = taxOn(t1000);
    var gross1000 = floor1000(Math.max(0, fxNet));
    var taxNoCf = taxOn(gross1000);
    var saving = taxNoCf.total - tax.total;
    var salNet = salaryIncome(i.salary);
    var totalBefore = salNet + i.other_non_salary + Math.max(0, fxNet);
    var depLost = i.is_tax_dependent && totalBefore > 620000;
    var lostByFx = depLost && (salNet + i.other_non_salary) <= 620000;
    var usedAny = (u3 + u2 + u1) > 0;
    var needLossFiling = fxNet < 0 || usedAny || carryNext > 0;
    // 申告要否（参考目安）
    var otherIncome = Math.max(0, fxNet) + Math.max(0, i.other_non_salary);
    var incomeTaxFiling;
    if (i.employment === 'salary1') incomeTaxFiling = (otherIncome > 200000) || i.refund_filing || (taxableRaw > 0 && i.salary > 20000000);
    else incomeTaxFiling = taxableRaw > 0 || i.refund_filing;
    var twenty_refund_trap = i.employment === 'salary1' && i.refund_filing && otherIncome > 0 && otherIncome <= 200000;
    var resident_trap = i.employment === 'salary1' && otherIncome > 0 && otherIncome <= 200000 && !i.refund_filing;
    var residentFiling = fxNet > 0 || fxNet < 0 ? true : false;
    return {
      input: i, fx_net: fxNet, eff: { y3: e3, y2: e2, y1: e1 },
      used: { y3: u3, y2: u2, y1: u1 }, expired_y3: exp3, carry_next: carryNext,
      fx_taxable: taxableRaw, taxable_1000: t1000, tax: tax, tax_without_cf: taxNoCf, saving: saving,
      salary_net: salNet, total_income_before_cf: totalBefore,
      dependent_lost_by_fx: lostByFx, dependent_over: depLost,
      income_tax_filing_required: !!incomeTaxFiling, resident_tax_filing_required: residentFiling,
      loss_filing_recommended: needLossFiling,
      twenty_refund_trap: twenty_refund_trap, resident_20man_trap: resident_trap,
      overseas_warning: i.overseas_fx !== 0,
      chain_broken: !cf && (i.loss_y3 + i.loss_y2 + i.loss_y1) > 0,
      expiry_warning: exp3 > 0
    };
  }
  var api = { calc: calc, salaryIncome: salaryIncome, taxOn: taxOn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FxCalc = api;
})(typeof self !== 'undefined' ? self : this);
