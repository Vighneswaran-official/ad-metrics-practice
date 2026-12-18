(function (AM) {
  'use strict';

  const {
    pick, N, cap, int, NAME, money, pct, F, R, STAGE, LV, T,
    CVRS, world, BIZ, PLAT, ASK, WHY, GOAL, FX, FX2, PAIR, ACT,
    evalAns, cleanNum
  } = AM;

  const $ = (i) => document.getElementById(i);
  const b = (s) => `<strong>${s}</strong>`;
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
  const outName = (s) => s.label || NAME[s.out];

  function step(p, w) {
    const r = R[p];
    return {
      why: WHY[p](w),
      pair: [NAME[r[0]], NAME[r[1]]],
      out: r[2],
      val: w[r[2]],
      how: r[3],
      calc: r[4](F(r[0], w[r[0]]), F(r[1], w[r[1]])) + ' = ' + F(r[2], w[r[2]])
    };
  }

  const st = (pair, out, val, how, calc, label, why) => ({
    pair, out, val, how, calc, label, why
  });

  function make(t) {
    const w = world();
    const biz = pick(BIZ);
    const pl = pick(t.sp === 'video' ? ['Instagram', 'Facebook', 'Meta Ads'] : PLAT);
    let two = null;
    const intro = `A ${biz} runs a ${STAGE[t.lv][2]} ${pl} campaign. `;
    let text;
    let given = {};
    let steps;
    let ans;
    let note = '';

    if (!t.sp) {
      t.g.forEach((k) => {
        given[k] = w[k];
      });
      const target = given.V && (t.want === 'I' || t.want === 'B' || t.want === 'K');
      const s = [];
      const verb = [];
      if (given.B) s.push(`It spends ${b(F('B', w.B))}`);
      ['I', 'K', 'V'].forEach((k) => {
        if (given[k]) verb.push(b(`${N(w[k])} ${NAME[k]}`));
      });
      if (verb.length) {
        s.push(target && verb.length === 1 ? `It needs ${verb[0]}` : `It gets ${list(verb)}`);
      }
      const m = t.g
        .filter((k) => !'IKVB'.includes(k))
        .map((k) => `${k === 'AOV' ? 'average order value' : NAME[k]} is ${b(F(k, w[k]))}`);
      if (m.length) s.push(cap(list(m)));
      const a = ASK[t.want];
      const ask =
        t.want === 'B'
          ? target
            ? 'How much budget does it need?'
            : 'How much did it spend?'
          : 'IKV'.includes(t.want)
            ? a + (target ? ' does it need?' : ' does it get?')
            : a;
      text = intro + s.join('. ') + '. ' + b(ask);
      steps = t.p.map((p) => step(p, w));
      ans = w[t.want];
      if (t.extra) {
        note = `You did not need ${NAME[t.extra]}. Interview questions often include an extra number.`;
      }
    } else if (t.sp === 'daily') {
      const n = pick([5, 7, 10, 14, 15, 20, 30]);
      if (!int(w.B / n / 10)) return null;
      const d = w.B / n;
      given = { CPC: w.CPC, CVR: w.CVR, d, n };
      text = intro + `It spends ${b('₹' + N(d) + ' a day')} for ${b(n + ' days')}. CPC is ${b(F('CPC', w.CPC))} and CVR is ${b(F('CVR', w.CVR))}. ${b('How many conversions does it get in total?')}`;
      steps = [
        st(['daily budget', 'days'], 'B', w.B, 'Daily budget × days', `₹${N(d)} × ${n} = ${F('B', w.B)}`, '', `You spend the same ₹${N(d)} every day for ${n} days. Add it all up.`),
        step('K_BC', w),
        step('V_KC', w)
      ];
      ans = w.V;
    } else if (t.sp === 'uplift') {
      const c = pick(CVRS.filter((x) => x > w.CVR && int((w.K * x) / 100)));
      if (!c) return null;
      const v = Math.round((w.K * c) / 100);
      given = { B: w.B, CPC: w.CPC, c0: w.CVR, c };
      text = intro + `Budget is ${b(F('B', w.B))} and CPC is ${b(F('CPC', w.CPC))}. After a landing page fix, CVR rises from ${b(w.CVR + '%')} to ${b(c + '%')}. ${b('How many extra conversions does it get?')}`;
      steps = [
        step('K_BC', w),
        st(['clicks', 'old CVR'], '', w.V, 'Clicks × old CVR', `${N(w.K)} × ${w.CVR}% = ${N(w.V)}`, 'conversions before', WHY.V_KC(w)),
        st(['clicks', 'new CVR'], '', v, 'Clicks × new CVR', `${N(w.K)} × ${c}% = ${N(v)}`, 'conversions after', WHY.V_KC({ K: w.K, CVR: c })),
        st(['after', 'before'], 'X', v - w.V, 'After − before', `${N(v)} − ${N(w.V)} = ${N(v - w.V)}`, '', `You had ${N(w.V)} and now you have ${N(v)}. How many more is that?`)
      ];
      ans = v - w.V;
      two = {
        names: ['Before the fix', 'After the fix'],
        m: [
          { B: w.B, CPC: w.CPC, CVR: w.CVR },
          { B: w.B, CPC: w.CPC, CVR: c }
        ],
        to: [[[0, 'K'], [1, 'K']], [[0, 'V']], [[1, 'V']], []]
      };
    } else if (t.sp === 'compare') {
      const c = pick([5, 8, 10, 12, 15, 16, 20, 25, 30, 40, 50]);
      const cv = pick(CVRS);
      const k = w.B / c;
      const v = (k * cv) / 100;
      if (c === w.CPC || !int(k) || !int(v) || v < 3 || Math.round(v) === w.V) return null;
      const d = Math.abs(Math.round(v) - w.V);
      given = { B: w.B, CPC: w.CPC, CVR: w.CVR, c, cv };
      text = `A ${biz} tests two campaigns, each with a budget of ${b(F('B', w.B))}. Campaign A has CPC ${b('₹' + w.CPC)} and CVR ${b(w.CVR + '%')}. Campaign B has CPC ${b('₹' + c)} and CVR ${b(cv + '%')}. ${b('How many more conversions does the better campaign get?')}`;
      steps = [
        st(['cost', 'A’s CPC'], '', w.K, 'Cost ÷ CPC', `${F('B', w.B)} ÷ ₹${w.CPC} = ${N(w.K)}`, 'A’s clicks', WHY.K_BC(w)),
        st(['A’s clicks', 'A’s CVR'], '', w.V, 'Clicks × CVR', `${N(w.K)} × ${w.CVR}% = ${N(w.V)}`, 'A’s conversions', WHY.V_KC(w)),
        st(['cost', 'B’s CPC'], '', k, 'Cost ÷ CPC', `${F('B', w.B)} ÷ ₹${c} = ${N(k)}`, 'B’s clicks', WHY.K_BC({ B: w.B, CPC: c })),
        st(['B’s clicks', 'B’s CVR'], '', v, 'Clicks × CVR', `${N(k)} × ${cv}% = ${N(v)}`, 'B’s conversions', WHY.V_KC({ K: k, CVR: cv })),
        st(['A’s conversions', 'B’s conversions'], 'X', d, 'Bigger − smaller', `${N(Math.max(v, w.V))} − ${N(Math.min(v, w.V))} = ${N(d)}`, '', `A got ${N(w.V)} and B got ${N(v)}. Take the small number away from the big one.`)
      ];
      two = {
        names: ['Campaign A', 'Campaign B'],
        m: [
          { B: w.B, CPC: w.CPC, CVR: w.CVR },
          { B: w.B, CPC: c, CVR: cv }
        ],
        to: [[[0, 'K']], [[0, 'V']], [[1, 'K']], [[1, 'V']], []]
      };
      ans = d;
      note = `Campaign ${v > w.V ? 'B' : 'A'} wins.`;
    } else if (t.sp === 'days') {
      const n = pick([5, 6, 8, 10, 12, 15, 16, 20, 24, 25, 30, 40]);
      if (!int(w.B / n / 10)) return null;
      const d = w.B / n;
      given = { V: w.V, CPA: w.CPA, d };
      text = intro + `CPA is ${b(F('CPA', w.CPA))} and the daily budget is ${b('₹' + N(d))}. ${b(`How many days will it take to get ${N(w.V)} conversions?`)}`;
      steps = [
        step('B_VA', w),
        st(['cost', 'daily budget'], 'T', n, 'Total cost ÷ Daily budget', `${F('B', w.B)} ÷ ₹${N(d)} = ${n}`, '', `Think of ${F('B', w.B)} in a piggy bank. You take out ₹${N(d)} each day. How many days until it is empty?`)
      ];
      ans = n;
    } else {
      const r = pick([4, 5, 8, 10, 12, 15, 20, 25, 30]);
      const cpv = (w.CPC * r) / 100;
      if (cpv > 6) return null;
      given = { CPV: cpv, VTR: r, CVR: w.CVR };
      text = `A ${biz} runs a video campaign on ${pl}. CPV is ${b(F('CPV', cpv))}, view-to-click rate is ${b(r + '%')} and CVR is ${b(w.CVR + '%')}. ${b('What is the CPA?')}`;
      steps = [
        st(['CPV', 'view-to-click rate'], 'CPC', w.CPC, 'CPV ÷ view-to-click rate', `${F('CPV', cpv)} ÷ ${r}% = ${F('CPC', w.CPC)}`, '', `Pretend you got 100 video views. They cost ${F('B', cpv * 100)}, and ${r} people click. Share the money between those clicks.`),
        step('A_CV', w)
      ];
      ans = w.CPA;
    }

    text = text.replace(/\. cPA/g, '. CPA');
    return {
      t: t.id,
      fver: 2,
      sig: t.id + ':' + Object.values(given).join(','),
      calc: steps.map((s) => s.calc).join('|'),
      two,
      text,
      given,
      steps,
      ans,
      note,
      want: t.want,
      shown: 0,
      done: 0,
      msg: '',
      cls: '',
      draft: ''
    };
  }

  // Persistent state (same storage key so earlier progress and seen questions still load)
  const KEY = 'adMetricsPractice1';
  let S = { level: '1', find: 'all', seen: [], used: [], ok: 0, total: 0, streak: 0, best: 0, by: {}, view: 'prac', q: null };
  const seen = new Set();
  const desk = () => matchMedia('(pointer:fine)').matches;
  const merge = () => {
    try {
      JSON.parse(localStorage.getItem(KEY))?.seen?.forEach((x) => seen.add(x));
    } catch (e) {}
  };
  const save = () => {
    merge();
    S.seen = [...seen];
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  };
  const pool = () => T.filter((t) => (S.level === '0' || String(t.lv) === String(S.level)) && (S.find === 'all' || t.want === S.find));

  function fresh(only) {
    let ts = only != null ? [T[only]] : pool();
    const last = S.q?.t;
    merge();
    if (only == null) {
      let left = ts.filter((t) => !S.used.includes(t.id));
      if (!left.length) {
        S.used = S.used.filter((i) => !ts.some((t) => t.id === i));
        left = ts;
      }
      ts = left.length > 1 ? left.filter((t) => t.id !== last) : left;
    }
    for (let i = 0; i < 4000; i++) {
      const q = make(pick(ts));
      if (q && !seen.has(q.sig) && !seen.has(q.calc)) {
        seen.add(q.calc);
        if (!S.used.includes(q.t)) S.used.push(q.t);
        S.q = q;
        save();
        draw();
        scrollTo(0, 0);
        if (desk()) $('ans').focus({ preventScroll: true });
        return;
      }
    }
    S.q.msg = 'You have finished every question of this kind. Choose another level or another thing to find.';
    S.q.cls = 'no';
    draw();
  }

  function filters() {
    const w = [...new Set(T.filter((t) => S.level === '0' || String(t.lv) === String(S.level)).map((t) => t.want))];
    if (S.find !== 'all' && !w.includes(S.find)) S.find = 'all';
    $('levels').innerHTML = LV.map(([v, n]) => `<button data-l="${v}" aria-pressed="${v === String(S.level)}">${n}</button>`).join('');
    $('stage-sel').innerHTML = LV.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
    $('stage-sel').value = String(S.level);
    $('find').innerHTML = '<option value="all">Anything</option>' + w.map((k) => `<option value="${k}">${cap(NAME[k])}</option>`).join('');
    $('find').value = S.find;
    const on = $('levels').querySelector('[aria-pressed=true]');
    if (on) $('levels').scrollLeft = on.offsetLeft - $('levels').offsetLeft - 60;
  }

  function map(q, full) {
    const val = (m, k) => (m[k] != null ? F(k, m[k]) : null);
    let hot = '';
    if (q.two) {
      const m = q.two.m.map((x) => ({ ...x }));
      q.steps.slice(0, full).forEach((s, i) => q.two.to[i].forEach(([j, k]) => { m[j][k] = s.val; }));
      return `<table class="vs"><thead><tr><th></th>${q.two.names.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${['B', 'CPC', 'K', 'CVR', 'V'].map((k) => `<tr><th class="${'KV'.includes(k) ? k : 'B'}">${cap(NAME[k])}</th>${m.map((x) => `<td>${val(x, k) ?? '?'}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="more"><div class="cell want">${T[q.t].sp === 'compare' ? 'Difference in conversions' : 'Extra conversions'}<span class="n">${q.done ? N(q.ans) : 'Find this'}</span></div></div>`;
    }
    const m = { ...q.given };
    q.steps.slice(0, full).forEach((s) => {
      if (s.out) {
        m[s.out] = s.val;
        hot = s.out;
      }
    });
    const c = (k, cls, l) => `<div class="cell ${cls} ${q.want === k ? 'want' : ''} ${hot === k ? 'hot' : ''}">${l || cap(NAME[k])}<span class="n">${val(m, k) ?? (q.want === k ? 'Find this' : '–')}</span></div>`;
    const rate = (k) => `<span class="${q.want === k ? 'want' : ''}">${k} <b>${val(m, k) ?? (q.want === k ? '?' : '–')}</b></span>`;
    const extra = [];
    if (m.B != null || q.want === 'B' || m.d != null) extra.push(c('B', 'cost', m.d != null ? 'Total cost' : 'Cost'));
    if (m.d != null) extra.push(`<div class="cell cost">Daily budget<span class="n">₹${N(m.d)}</span></div>`);
    if (m.n != null) extra.push(`<div class="cell cost">Days<span class="n">${m.n}</span></div>`);
    if (q.want === 'T') extra.push(c('T', 'cost'));
    if (m.CPV != null) extra.push(c('CPV', 'cost'), c('VTR', 'cost', 'View-to-click'));
    if (m.AOV != null) extra.push(c('AOV', 'cost'));
    if (q.want === 'ROAS') extra.push(c('ROAS', 'cost'));
    return `<div class="rates">${rate('CTR')}${rate('CVR')}</div><div class="fun">${[['I', 'CPM'], ['K', 'CPC'], ['V', 'CPA']].map(([a, k]) => `<div>${c(a, a)}${c(k, 'cost')}</div>`).join('')}</div>${extra.length ? `<div class="more">${extra.join('')}</div>` : ''}`;
  }

  const isCost = (x) => x.how === 'Impressions ÷ 1000 × CPM';
  function stepCard(x, k, open) {
    const name = cap(outName(x));
    const how = isCost(x) ? 'Impressions × CPM ÷ 1000' : x.how;
    const calc = isCost(x) ? x.calc.replace(/^(\S+) ÷ 1000 × (\S+) =/, '$1 × $2 ÷ 1000 =') : x.calc;
    return `<div class="st"><h3>Step ${k + 1}</h3><div class="calc"><div>${name} = ${how}</div>${open ? `<div>${name} = ${calc}</div>` : '<div>Now you calculate it and type your answer.</div>'}</div>${x.why ? `<p>${x.why}</p>` : ''}</div>`;
  }

  function preview() {
    const r = S.q ? evalAns($('ans').value, pct.includes(S.q.want)) : null;
    $('ans-pre').innerHTML =
      r?.err === 2
        ? '<span class="err">Can’t divide by 0</span>'
        : r?.expr
          ? `<button type="button" id="ans-apply">= ${Number(r.val.toPrecision(12)).toLocaleString('en-IN', { maximumFractionDigits: 4 })} (click or press =)</button>`
          : '';
  }

  function draw() {
    const q = S.q;
    const full = Math.floor(q.shown / 2);
    const names = q.steps.map(outName);
    const stg = STAGE[T[q.t].lv];
    $('streak').textContent = 'Streak ' + S.streak;
    $('nav-streak').textContent = 'Streak ' + S.streak;
    $('stage').className = 'stage ' + stg[1];
    $('stage').textContent = stg[0];
    $('q').innerHTML = q.text;
    $('map').innerHTML = map(q, full);
    $('anslab').textContent = `Type ${NAME[q.want]}${money.includes(q.want) ? ' (₹)' : pct.includes(q.want) ? ' (%)' : ''} or math`;
    $('ans').value = q.draft;
    preview();
    $('msg').textContent = q.msg;
    $('msg').className = q.cls;
    const end = !!q.done;
    $('form').hidden = $('hint').hidden = end;
    $('like').hidden = !end;
    $('next').textContent = end ? 'Next question' : 'Skip';
    $('next').className = end ? 'pri' : '';
    $('hint').textContent = q.plan ? 'Show answer' : 'Teach me';
    $('steps').innerHTML = q.plan
      ? `<div class="st"><h3>What do they want?</h3><p>They want ${GOAL[q.want]}.</p><p style="margin-top:6px">${names.length > 1 ? `First find ${b(names.slice(0, -1).join(', then '))}. Then find ${b(names.at(-1))}.` : 'You can get it in one step.'}</p></div>` +
        q.steps.slice(0, Math.ceil(q.shown / 2)).map((x, k) => stepCard(x, k, k < full)).join('') +
        (end && q.note ? `<div class="st"><p>${q.note}</p></div>` : '')
      : '<div class="empty"><h3>Need a hand?</h3><p>Press <strong>Teach me</strong> — or submit an answer — and each step appears here with the formula and plain-English reasoning.</p><p>Tip: Type math like <code>12000 / 24 * 1000</code> or <code>500 * 4%</code> directly in the answer box.</p></div>';
  }

  function finish(ok) {
    const q = S.q;
    if (q.done) return;
    const l = T[q.t].lv;
    const a = S.by[l] || (S.by[l] = { ok: 0, n: 0 });
    q.done = 1;
    q.plan = 1;
    q.shown = q.steps.length * 2;
    S.total++;
    a.n++;
    if (ok) {
      S.ok++;
      a.ok++;
      S.streak++;
      S.best = Math.max(S.best, S.streak);
    } else {
      S.streak = 0;
    }
  }

  $('ans-pre').addEventListener('click', (e) => {
    if (e.target.id !== 'ans-apply') return;
    const r = evalAns($('ans').value, pct.includes(S.q.want));
    if (r && Number.isFinite(r.val)) {
      $('ans').value = cleanNum(r.val);
      S.q.draft = $('ans').value;
      save();
      preview();
      if (desk()) $('ans').focus({ preventScroll: true });
    }
  });

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = S.q;
    if (q.done) return;
    const r = evalAns($('ans').value, pct.includes(q.want));
    const v = r && !r.err ? r.val : NaN;
    const near = (a, c) => Math.abs(a - c) <= Math.max(0.011, Math.abs(c) * 0.002);
    q.draft = $('ans').value;
    q.cls = 'no';
    if (r?.err === 2) q.msg = 'Can’t divide by 0.';
    else if (!Number.isFinite(v)) q.msg = 'Type a number or math, such as 12000 / 24.';
    else if (near(v, q.ans)) {
      finish(true);
      q.cls = 'ok';
      q.msg = `Correct! The answer is ${F(q.want, q.ans)}.`;
      $('ans').blur();
    } else {
      q.plan = 1;
      q.shown = Math.max(q.shown, q.steps.length * 2 - 1);
      const mid = q.steps.slice(0, -1).find((s) => near(v, s.val));
      const where = innerWidth < 900 ? 'below' : 'on the right';
      q.msg = mid
        ? `Your answer is wrong — that is ${outName(mid)}. Follow the steps ${where} to find ${NAME[q.want]}.`
        : [100, 0.01].some((f) => near(v, q.ans * f))
          ? `Your answer is wrong. Very close — check the percentage (5% = 5 ÷ 100). Follow the steps ${where}.`
          : [1000, 0.001].some((f) => near(v, q.ans * f))
            ? `Your answer is wrong. Very close — CPM is per 1,000 impressions, so check the 1000. Follow the steps ${where}.`
            : `Your answer is wrong. Check the steps ${where} and try again.`;
    }
    save();
    draw();
    if (!q.done && q.plan && innerWidth < 900) {
      $('msg').scrollIntoView({
        block: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'
      });
    }
  });

  $('ans').addEventListener('input', () => {
    const raw = $('ans').value;
    if (raw.includes('=')) {
      const r = evalAns(raw.replace(/=/g, ''), pct.includes(S.q.want));
      if (r && Number.isFinite(r.val)) $('ans').value = cleanNum(r.val);
    }
    S.q.draft = $('ans').value;
    save();
    preview();
  });

  $('ans').addEventListener('focus', () => {
    if (!desk()) document.body.classList.add('typing');
  });
  $('ans').addEventListener('blur', () => document.body.classList.remove('typing'));

  $('hint').addEventListener('click', () => {
    const q = S.q;
    if (!q.plan) {
      q.plan = 1;
      q.shown = q.steps.length * 2 - 1;
    } else {
      q.shown = q.steps.length * 2;
    }
    if (q.shown >= q.steps.length * 2) {
      finish(false);
      q.msg = `The answer is ${F(q.want, q.ans)}. Try the same kind with new numbers.`;
      q.cls = '';
    }
    save();
    draw();
    if (innerWidth < 900) {
      (q.done ? $('msg') : $('steps')).scrollIntoView({
        block: q.done ? 'center' : 'start',
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'
      });
    }
  });

  $('next').addEventListener('click', () => fresh());
  $('like').addEventListener('click', () => fresh(S.q.t));
  $('levels').addEventListener('click', (e) => {
    const l = e.target.dataset.l;
    if (l && l !== String(S.level)) {
      S.level = l;
      filters();
      fresh();
    }
  });
  $('stage-sel').addEventListener('change', (e) => {
    S.level = e.target.value;
    filters();
    fresh();
  });
  $('find').addEventListener('change', (e) => {
    S.find = e.target.value;
    fresh();
  });

  // Formulas & Tricks
  const fcards = (a) =>
    a
      .map(
        (g) =>
          `<article class="fc"><h3>${g[0].split(' = ')[0]}</h3>${g
            .map((l) => {
              const [x, y] = l.split(' = ');
              return `<p><b>${x}</b> = ${y}</p>`;
            })
            .join('')}</article>`
      )
      .join('');
  $('fx').innerHTML = fcards(FX);
  $('fx2').innerHTML = fcards(FX2);
  $('pairs').innerHTML = PAIR.map(([a, w]) => `<div class="rw"><span>${w}</span><b>${a}</b></div>`).join('');

  function gmake() {
    const w = world();
    const [v, ns, n] = pick(ACT);
    const V = N(w.V);
    const K = N(w.K);
    const I = N(w.I);
    const c = (x) => F('CPC', x);
    const a = pick(PAIR)[0];
    const [q, l] = pick(
      {
        CVR: [
          [`${K} people click. ${V} of them ${v}.`, 'CVR = Conversions ÷ Clicks × 100'],
          [`${K} people click. ${w.CVR}% of them ${v}. How many ${ns}?`, 'Conversions = Clicks × CVR'],
          [`You need ${V} ${ns}. Out of the people who click, ${w.CVR}% ${v}. How many clicks?`, 'Clicks = Conversions ÷ CVR']
        ],
        CTR: [
          [`${I} people see the ad. ${K} of them click.`, 'CTR = Clicks ÷ Impressions × 100'],
          [`${I} people see the ad. ${w.CTR}% of them click. How many clicks?`, 'Clicks = Impressions × CTR'],
          [`You need ${K} clicks. Out of the people who see the ad, ${w.CTR}% click. How many impressions?`, 'Impressions = Clicks ÷ CTR']
        ],
        CPC: [
          [`You spend ${c(w.B)} and get ${K} clicks.`, 'CPC = Cost ÷ Clicks'],
          [`You have ${c(w.B)}. One click costs ${c(w.CPC)}. How many clicks?`, 'Clicks = Cost ÷ CPC'],
          [`You want ${K} clicks. One click costs ${c(w.CPC)}. How much will you spend?`, 'Cost = Clicks × CPC']
        ],
        CPA: [
          [`You spend ${c(w.B)} and get ${V} ${ns}.`, 'CPA = Cost ÷ Conversions'],
          [`You have ${c(w.B)}. One ${n} costs you ${c(w.CPA)}. How many ${ns}?`, 'Conversions = Cost ÷ CPA'],
          [`You want ${V} ${ns}. One ${n} costs you ${c(w.CPA)}. How much will you spend?`, 'Cost = Conversions × CPA']
        ],
        CPM: [
          [`You spend ${c(w.B)}. The ad is seen ${I} times.`, 'CPM = Cost ÷ Impressions × 1000'],
          [`You have ${c(w.B)}. 1,000 impressions cost ${c(w.CPM)}. How many impressions?`, 'Impressions = Cost ÷ CPM × 1000'],
          [`You want ${I} impressions. 1,000 impressions cost ${c(w.CPM)}. How much will you spend?`, 'Cost = Impressions × CPM ÷ 1000']
        ],
        ROAS: [
          [`You spend ${c(w.B)} on ads and earn ${c(w.B * w.ROAS)}.`, 'ROAS = Revenue ÷ Cost'],
          [`You spend ${c(w.B)}. Every ₹1 brings back ₹${w.ROAS}. How much do you earn?`, 'Revenue = Cost × ROAS']
        ]
      }[a]
    );
    return { a, q, l, n: ns, bad: [], ok: false };
  }

  function gnew() {
    merge();
    const last = S.g?.a;
    let g;
    let i = 0;
    do g = gmake();
    while ((seen.has('G' + g.q) || g.a === last) && i++ < 3000);
    seen.add('G' + g.q);
    S.g = g;
    save();
    gdraw();
  }

  function gdraw() {
    const g = S.g;
    const rate = g.a === 'CTR' || g.a === 'CVR';
    const last = g.bad.at(-1);
    $('gq').textContent = g.q;
    $('gb').innerHTML = PAIR.map(([a]) => `<button data-g="${a}" class="${g.ok && a === g.a ? 'ok' : ''}" ${g.ok || g.bad.includes(a) ? 'disabled' : ''}>${a}</button>`).join('');
    $('gm').innerHTML = g.ok
      ? `Yes! ${'CVR CPA'.includes(g.a) && g.n !== 'conversions' ? cap(g.n) + ' are conversions. ' : ''}${PAIR.find((p) => p[0] === g.a)[1]} means ${b(g.a)}.<br>${b(g.l)}`
      : last
        ? `Not ${last}. ${rate ? 'There is no ₹ here, so it is CTR or CVR.' : 'There is ₹ here, so look for the other word: clicks, conversions, impressions or revenue.'}`
        : '';
    $('gn').textContent = g.ok ? 'Next' : 'Skip';
    $('gn').className = g.ok ? 'pri' : '';
  }

  $('gb').addEventListener('click', (e) => {
    const a = e.target.dataset.g;
    if (!a) return;
    if (a === S.g.a) S.g.ok = true;
    else S.g.bad.push(a);
    save();
    gdraw();
  });
  $('gn').addEventListener('click', gnew);

  function sub() {
    const s = ['fx', 'tr'].includes(S.sub) ? S.sub : 'gl';
    for (const x of document.querySelectorAll('[data-s]')) {
      x.setAttribute('aria-pressed', x.dataset.s === s);
      $('s-' + x.dataset.s).hidden = x.dataset.s !== s;
    }
    if (s === 'tr') S.g ? gdraw() : gnew();
  }
  $('sub').addEventListener('click', (e) => {
    if (e.target.dataset.s) {
      S.sub = e.target.dataset.s;
      save();
      sub();
      scrollTo(0, 0);
    }
  });

  // Progress & Navigation
  function progress() {
    $('nums').innerHTML = [
      [S.ok, 'Solved'],
      [S.total ? Math.round((S.ok / S.total) * 100) + '%' : '–', 'Without help'],
      [S.streak, 'Streak'],
      [S.best, 'Best streak']
    ]
      .map(([n, l]) => `<div><span class="n" style="color:var(--ink)">${n}</span><span>${l}</span></div>`)
      .join('');
    $('bars').innerHTML = LV.slice(0, 4)
      .map(([v, n]) => {
        const a = S.by[v] || { ok: 0, n: 0 };
        return `<div><div class="t"><b>${n}</b><span>${a.n ? `${a.ok} of ${a.n}` : 'Not started'}</span></div><div class="b"><i style="width:${a.n ? (a.ok / a.n) * 100 : 0}%"></i></div></div>`;
      })
      .join('');
  }

  function show() {
    for (const v of ['prac', 'form', 'prog']) $('v-' + v).hidden = v !== S.view;
    for (const x of document.querySelectorAll('[data-v]')) {
      if (x.dataset.v === S.view) x.setAttribute('aria-current', 'page');
      else x.removeAttribute('aria-current');
    }
    if (S.view === 'form') sub();
    if (S.view === 'prog') progress();
    save();
    scrollTo(0, 0);
  }

  $('nav').addEventListener('click', (e) => {
    const x = e.target.closest('[data-v]');
    if (x) {
      S.view = x.dataset.v;
      show();
    }
  });
  $('reset').addEventListener('click', () => {
    S.ok = S.total = S.streak = S.best = 0;
    S.by = {};
    save();
    draw();
    progress();
  });

  function start(d) {
    let o = d && d.q ? d : null;
    if (!o) {
      try {
        o = JSON.parse(localStorage.getItem(KEY));
      } catch (e) {}
    }
    if (o && Array.isArray(o.seen)) S = { ...S, ...o };
    if (!['prac', 'form', 'prog'].includes(S.view)) S.view = 'prac';
    if (S.by == null) S.by = {};
    S.seen.forEach((x) => seen.add(x));
    filters();
    if (S.q && S.q.fver === 2 && T[S.q.t] && (S.q.two || !['uplift', 'compare'].includes(T[S.q.t].sp))) draw();
    else fresh();
    show();
  }

  start();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})((window.AdMetrics = window.AdMetrics || {}));
