// usage: node run_cases.js cases.json  -> prints JSON results (stdout)
const { calc } = require('../calc.js');
const cases = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const out = cases.map(c => { const r = calc(c); return {
  fx_net: r.fx_net, used: [r.used.y3, r.used.y2, r.used.y1], taxable: r.fx_taxable,
  income: r.tax.income, recon: r.tax.recon, resident: r.tax.resident, total: r.tax.total,
  saving: r.saving, carry: r.carry_next, exp3: r.expired_y3, before: r.total_income_before_cf, dep_lost: r.dependent_over }; });
process.stdout.write(JSON.stringify(out));
