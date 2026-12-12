'use strict';
(function () {
  var KEY = 'fx_tax_carryforward_checker_v1';
  var NUM = ['salary','other_non_salary','fx_gross_profit','fx_expenses','other_futures_net','overseas_fx','loss_y3','loss_y2','loss_y1'];
  var CHK = ['refund_filing','is_tax_dependent','kokuho','continuous_filing'];
  var DEFAULT_CHK = { continuous_filing: true };
  function $(id) { return document.getElementById(id); }
  function yen(v) { return Number(v).toLocaleString('ja-JP') + '円'; }
  function read() {
    var o = { employment: $('employment').value };
    NUM.forEach(function (k) { var v = $(k).value; o[k] = v === '' ? 0 : Number(v); if (!isFinite(o[k])) o[k] = 0; });
    CHK.forEach(function (k) { o[k] = $(k).checked; });
    return o;
  }
  function raw() { var o = { employment: $('employment').value }; NUM.forEach(function (k) { o[k] = $(k).value; }); CHK.forEach(function (k) { o[k] = $(k).checked; }); return o; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(raw())); } catch (e) {} }
  function load() {
    try {
      var s = localStorage.getItem(KEY); if (!s) return;
      var o = JSON.parse(s);
      if (o.employment) $('employment').value = o.employment;
      NUM.forEach(function (k) { if (o[k] !== undefined) $(k).value = o[k]; });
      CHK.forEach(function (k) { if (o[k] !== undefined) $(k).checked = !!o[k]; });
    } catch (e) {}
  }
  function pill(t, c) { return '<span class="pill ' + c + '">' + t + '</span>'; }
  function alertBox(t, w) { return '<div class="alert' + (w ? ' w' : '') + '">' + t + '</div>'; }
  var last = '';
  function render() {
    var r = FxCalc.calc(read());
    var b = '';
    b += r.income_tax_filing_required ? pill('所得税の確定申告：必要', 'ng') : pill('所得税の確定申告：不要の目安', 'ok');
    b += r.resident_tax_filing_required ? pill('住民税の申告：必要（市区町村）', 'ng') : pill('住民税の申告：該当なし', 'ok');
    if (r.loss_filing_recommended) b += pill('損失繰越の申告：推奨', 'warn');
    $('badges').innerHTML = b;
    var rows = [
      ['今年の純損益（繰越前）', yen(r.fx_net)],
      ['繰越控除の使用（3年前/2年前/1年前）', yen(r.used.y3) + ' / ' + yen(r.used.y2) + ' / ' + yen(r.used.y1)],
      ['課税対象額（1,000円未満切捨て）', yen(r.taxable_1000)],
      ['所得税（15%）', yen(r.tax.income)], ['復興特別所得税（2.1%）', yen(r.tax.recon)], ['住民税（5%）', yen(r.tax.resident)],
      ['合計税額', yen(r.tax.total)], ['繰越控除による節税額', yen(r.saving)],
      ['翌年繰越残高', yen(r.carry_next)], ['今年失効する3年前分', yen(r.expired_y3)],
      ['合計所得金額（繰越控除前）', yen(r.total_income_before_cf)]
    ];
    $('rows').innerHTML = rows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('');
    var w = '';
    if (r.dependent_over) w += alertBox('<b>扶養外れトラップ</b>：繰越控除で税額が0円でも、扶養判定の「合計所得金額」は繰越控除前の ' + yen(r.total_income_before_cf) + ' で判定され、62万円を超えています。', false);
    if (r.resident_20man_trap) w += alertBox('<b>住民税20万円トラップ</b>：所得税は申告不要でも、住民税には20万円以下の申告不要制度がなく、市区町村への申告が必要です。', true);
    if (r.twenty_refund_trap) w += alertBox('<b>還付申告時の20万円ルール失効</b>：還付申告をする場合、20万円以下のFX所得も併せて申告が必要です。', false);
    if (r.chain_broken) w += alertBox('<b>連続申告要件</b>：連続して申告していない場合、繰越損失は使えません（計算では0円扱い）。', false);
    if (r.expiry_warning) w += alertBox('<b>3年期限切れ</b>：3年前の未消化分 ' + yen(r.expired_y3) + ' は今年で失効します。', true);
    if (r.overseas_warning) w += alertBox('<b>海外FX（無登録業者）</b>：総合課税で、国内FXとの損益通算・3年繰越控除はできません（本計算には含めていません）。', false);
    $('warnings').innerHTML = w;
    var max = Math.max(1, r.eff.y3, r.eff.y2, r.eff.y1);
    function line(lab, eff, used) {
      var left = eff - used;
      return '<div class="wf"><span class="lab">' + lab + '</span><span class="bar"><i style="width:' + (eff ? used / max * 100 : 0) + '%"></i></span><span class="v">消化 ' + yen(used) + '</span></div>' +
        '<div class="wf"><span class="lab"></span><span class="bar"><i class="x" style="width:' + (eff ? left / max * 100 : 0) + '%"></i></span><span class="v">残 ' + yen(left) + '</span></div>';
    }
    $('waterfall').innerHTML = '<p class="note">古い年から順に充当（FIFO）。今年の純利益: ' + yen(Math.max(0, r.fx_net)) + '</p>' + line('3年前', r.eff.y3, r.used.y3) + line('2年前', r.eff.y2, r.used.y2) + line('1年前', r.eff.y1, r.used.y1);
    last = '【FX・先物チェッカー 参考目安（2026年12月時点）】\n' + rows.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n');
  }
  var TRAPS = ['住民税20万円トラップ：所得税は申告不要でも住民税は申告が必要', '還付申告時の20万円ルール失効：医療費控除等の還付申告ならFX所得も申告', '繰越控除前の「合計所得金額」で扶養判定（令和8年分 62万円以下）', '連続申告要件＆3年期限切れ：毎年連続で申告しないと繰越権利が消滅', '海外FX（無登録業者）は総合課税・損益通算/繰越控除不可'];
  function init() {
    $('traps').innerHTML = TRAPS.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    load();
    document.querySelectorAll('input,select').forEach(function (el) { el.addEventListener('input', function () { save(); render(); }); el.addEventListener('change', function () { save(); render(); }); });
    $('resetBtn').addEventListener('click', function () {
      NUM.forEach(function (k) { $(k).value = ''; }); CHK.forEach(function (k) { $(k).checked = !!DEFAULT_CHK[k]; }); $('employment').value = 'salary1';
      try { localStorage.removeItem(KEY); } catch (e) {} render();
    });
    $('presetBtn').addEventListener('click', function () {
      $('salary').value = 5000000; $('fx_gross_profit').value = 700000; $('loss_y3').value = 500000; $('loss_y2').value = 400000; $('loss_y1').value = 200000; save(); render();
    });
    $('copyBtn').addEventListener('click', function () {
      var done = function () { $('copyBtn').textContent = 'コピーしました'; setTimeout(function () { $('copyBtn').textContent = '結果をコピー'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(last).then(done, function () { fallback(); });
      else fallback();
      function fallback() { var t = document.createElement('textarea'); t.value = last; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(t); done(); }
    });
    render();
  }
  init();
})();
