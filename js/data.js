(function (AM) {
  'use strict';

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const N = (x) => x.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const int = (x) => Math.abs(x - Math.round(x)) < 1e-7;

  const NAME = {
    I: 'impressions',
    K: 'clicks',
    V: 'conversions',
    B: 'cost',
    CTR: 'CTR',
    CVR: 'CVR',
    CPM: 'CPM',
    CPC: 'CPC',
    CPA: 'CPA',
    AOV: 'order value',
    ROAS: 'ROAS',
    X: 'extra conversions',
    T: 'days',
    CPV: 'CPV',
    VTR: 'view-to-click rate'
  };

  const money = ['B', 'CPM', 'CPC', 'CPA', 'AOV', 'CPV'];
  const pct = ['CTR', 'CVR', 'VTR'];
  const F = (k, v) => (money.includes(k) ? '₹' + N(v) : pct.includes(k) ? N(v) + '%' : N(v));

  // Formula rules: [first input, second input, output, how it is solved, calculation formatter]
  const R = {
    I_BM: ['B', 'CPM', 'I', 'Cost ÷ CPM × 1000', (a, b) => `${a} ÷ ${b} × 1000`],
    K_BC: ['B', 'CPC', 'K', 'Cost ÷ CPC', (a, b) => `${a} ÷ ${b}`],
    V_BA: ['B', 'CPA', 'V', 'Cost ÷ CPA', (a, b) => `${a} ÷ ${b}`],
    K_IR: ['I', 'CTR', 'K', 'Impressions × CTR', (a, b) => `${a} × ${b}`],
    V_KC: ['K', 'CVR', 'V', 'Clicks × CVR', (a, b) => `${a} × ${b}`],
    K_VC: ['V', 'CVR', 'K', 'Conversions ÷ CVR', (a, b) => `${a} ÷ ${b}`],
    I_KR: ['K', 'CTR', 'I', 'Clicks ÷ CTR', (a, b) => `${a} ÷ ${b}`],
    B_KC: ['K', 'CPC', 'B', 'Clicks × CPC', (a, b) => `${a} × ${b}`],
    B_IM: ['I', 'CPM', 'B', 'Impressions ÷ 1000 × CPM', (a, b) => `${a} ÷ 1000 × ${b}`],
    B_VA: ['V', 'CPA', 'B', 'Conversions × CPA', (a, b) => `${a} × ${b}`],
    A_CV: ['CPC', 'CVR', 'CPA', 'CPC ÷ CVR', (a, b) => `${a} ÷ ${b}`],
    C_AV: ['CPA', 'CVR', 'CPC', 'CPA × CVR', (a, b) => `${a} × ${b}`],
    M_CR: ['CPC', 'CTR', 'CPM', 'CPC × CTR × 1000', (a, b) => `${a} × ${b} × 1000`],
    C_MR: ['CPM', 'CTR', 'CPC', 'CPM ÷ 1000 ÷ CTR', (a, b) => `${a} ÷ 1000 ÷ ${b}`],
    R_IK: ['K', 'I', 'CTR', 'Clicks ÷ Impressions × 100', (a, b) => `${a} ÷ ${b} × 100`],
    R_KV: ['V', 'K', 'CVR', 'Conversions ÷ Clicks × 100', (a, b) => `${a} ÷ ${b} × 100`],
    C_BK: ['B', 'K', 'CPC', 'Cost ÷ Clicks', (a, b) => `${a} ÷ ${b}`],
    M_BI: ['B', 'I', 'CPM', 'Cost ÷ Impressions × 1000', (a, b) => `${a} ÷ ${b} × 1000`],
    A_BV: ['B', 'V', 'CPA', 'Cost ÷ Conversions', (a, b) => `${a} ÷ ${b}`],
    S_OA: ['AOV', 'CPA', 'ROAS', 'Order value ÷ CPA', (a, b) => `${a} ÷ ${b}`]
  };

  // Funnel stages: 1=Top of funnel, 2=Mid of funnel, 3=Bottom of funnel, 4=Full funnel
  const STAGE = {
    1: ['Top of funnel · Awareness', 's1', 'top-of-funnel awareness'],
    2: ['Mid of funnel · Consideration', 's2', 'mid-of-funnel consideration'],
    3: ['Bottom of funnel · Conversion', 's3', 'bottom-of-funnel conversion'],
    4: ['Full funnel · End-to-end', 's4', 'full-funnel']
  };

  const LV = [
    ['1', 'Top of funnel'],
    ['2', 'Mid of funnel'],
    ['3', 'Bottom of funnel'],
    ['4', 'Full funnel'],
    ['0', 'Mixed']
  ];

  const T = [
    ...['I_BM', 'B_IM', 'M_BI', 'R_IK', 'K_IR', 'I_KR', 'M_CR'].map((p) => [1, R[p].slice(0, 2), [p]]),
    [1, ['B', 'CPM', 'CTR'], ['I_BM', 'K_IR']],
    [1, ['K', 'CTR', 'CPM'], ['I_KR', 'B_IM']],
    ...['K_BC', 'B_KC', 'C_BK', 'R_KV', 'V_KC', 'K_VC', 'C_MR', 'C_AV'].map((p) => [2, R[p].slice(0, 2), [p]]),
    [2, ['B', 'CPC', 'CVR'], ['K_BC', 'V_KC']],
    [2, ['I', 'CTR', 'CVR'], ['K_IR', 'V_KC']],
    [2, ['V', 'CVR', 'CPC'], ['K_VC', 'B_KC']],
    [2, ['B', 'CPC', 'CTR'], ['K_BC', 'I_KR']],
    ...['V_BA', 'B_VA', 'A_BV', 'A_CV', 'S_OA'].map((p) => [3, R[p].slice(0, 2), [p]]),
    [3, ['B', 'CPA', 'CVR'], ['V_BA', 'K_VC']],
    [3, ['CPC', 'CVR', 'AOV'], ['A_CV', 'S_OA']],
    [3, ['CPM', 'CTR', 'CVR'], ['C_MR', 'A_CV']],
    [3, 'uplift'],
    [3, 'compare'],
    [3, 'days'],
    [4, ['B', 'CPM', 'CTR', 'CVR'], ['I_BM', 'K_IR', 'V_KC']],
    [4, ['V', 'CVR', 'CTR', 'CPM'], ['K_VC', 'I_KR', 'B_IM']],
    [4, ['B', 'CPA', 'CVR', 'CTR'], ['V_BA', 'K_VC', 'I_KR']],
    [4, ['I', 'CTR', 'CVR', 'CPA'], ['K_IR', 'V_KC', 'B_VA']],
    [4, ['CPM', 'CTR', 'CVR', 'AOV'], ['C_MR', 'A_CV', 'S_OA']],
    [4, ['I', 'CPM', 'CTR', 'CVR'], ['B_IM', 'K_IR', 'V_KC', 'A_BV']],
    [4, ['CPA', 'CVR', 'CTR'], ['C_AV', 'M_CR']],
    [4, ['B', 'CPC', 'CTR', 'CVR'], ['K_BC', 'V_KC'], 'CTR'],
    [4, ['CTR', 'CPC', 'CVR'], ['A_CV'], 'CTR'],
    [4, ['V', 'CVR', 'CPC', 'CTR'], ['K_VC', 'B_KC'], 'CTR'],
    [4, 'daily'],
    [4, 'video']
  ].map((t, i) => ({
    id: i,
    lv: t[0],
    g: t[1],
    p: t[2],
    extra: t[3],
    sp: typeof t[1] === 'string' ? t[1] : '',
    want: t[2] ? R[t[2].at(-1)][2] : { daily: 'V', uplift: 'X', compare: 'X', days: 'T', video: 'CPA' }[t[1]]
  }));

  const CTRS = [0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.25, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.5, 2.8, 3, 3.2, 3.5, 3.6, 4, 4.5, 4.8, 5, 6];
  const CVRS = [1, 1.2, 1.5, 1.6, 2, 2.4, 2.5, 3, 3.2, 3.5, 3.6, 4, 4.5, 4.8, 5, 6, 7, 7.5, 8, 9, 10, 12, 15];

  function world() {
    for (;;) {
      const CTR = pick(CTRS);
      const CVR = pick(CVRS);
      const K = 50 * (1 + Math.floor(Math.random() * 200));
      const CPC = 4 + Math.floor(Math.random() * 147);
      const V = (K * CVR) / 100;
      const I = (K * 100) / CTR;
      const CPA = (CPC * 100) / CVR;
      const ROAS = pick([1.5, 2, 2.5, 3, 3.5, 4, 5, 6]);
      if (!int(V) || !int(I / 100) || !int(CPA) || !int(CPA * ROAS) || !int(CPC * CTR * 10) || V < 3) continue;
      return {
        CTR,
        CVR,
        K,
        CPC,
        V: Math.round(V),
        I: Math.round(I),
        CPA: Math.round(CPA),
        ROAS,
        AOV: Math.round(CPA * ROAS),
        CPM: Math.round(CPC * CTR * 10),
        B: K * CPC
      };
    }
  }

  const BIZ = [
    'skincare brand', 'coding course', 'gym', 'wedding photographer', 'shoe store',
    'meal-planning app', 'travel agency', 'dental clinic', 'furniture shop', 'coffee brand',
    'language school', 'jewellery store', 'pet food brand', 'real estate firm', 'yoga studio',
    'mobile game', 'bakery', 'clothing label'
  ];
  const PLAT = ['Meta Ads', 'Google Ads', 'Instagram', 'Facebook', 'Google Search'];

  const ASK = {
    I: 'How many impressions',
    K: 'How many clicks',
    V: 'How many conversions',
    B: 'How much budget',
    CTR: 'What is the CTR?',
    CVR: 'What is the conversion rate (CVR)?',
    CPM: 'What is the CPM?',
    CPC: 'What is the CPC?',
    CPA: 'What is the CPA?',
    ROAS: 'What is the ROAS?'
  };

  const p100 = (v, who, act) => `${N(v)}% means ${N(v)} out of every 100 ${who} ${act}.`;

  const WHY = {
    I_BM: (w) => `Views come in bags of 1,000, and one bag costs ${F('B', w.CPM)}. How many bags can you buy with ${F('B', w.B)}? Then count 1,000 views for each bag.`,
    K_BC: (w) => `One click costs ${F('B', w.CPC)}, just like a sweet with a price tag. How many can you buy with ${F('B', w.B)}?`,
    V_BA: (w) => `One sale costs you ${F('B', w.CPA)}. How many sales can ${F('B', w.B)} pay for?`,
    K_IR: (w) => `${p100(w.CTR, 'people who see the ad', 'click')} There are ${N(w.I / 100)} hundreds in ${N(w.I)}, so take ${N(w.CTR)} from each hundred.`,
    V_KC: (w) => `${p100(w.CVR, 'people who click', 'buy')} There are ${N(w.K / 100)} hundreds in ${N(w.K)}, so take ${N(w.CVR)} from each hundred.`,
    K_VC: (w) => `We are walking backwards. ${p100(w.CVR, 'people who click', 'buy')} How many groups of 100 clicks do you need to get ${N(w.V)} buyers? The answer must be bigger than ${N(w.V)}.`,
    I_KR: (w) => `We are walking backwards. ${p100(w.CTR, 'people who see the ad', 'click')} How many groups of 100 people do you need to get ${N(w.K)} clicks? The answer must be bigger than ${N(w.K)}.`,
    B_KC: (w) => `One click costs ${F('B', w.CPC)}. You are paying for ${N(w.K)} of them.`,
    B_IM: (w) => `Put the views in bags of 1,000. That makes ${N(w.I / 1000)} bags, and each bag costs ${F('B', w.CPM)}.`,
    B_VA: (w) => `One sale costs ${F('B', w.CPA)}. You are paying for ${N(w.V)} of them.`,
    A_CV: (w) => {
      const n = w.CVR % 1 ? 1000 : 100;
      const v = Math.round((w.CVR * n) / 100);
      return `Pretend you got ${N(n)} clicks. They cost ${F('B', w.CPC * n)}, and ${v === 1 ? '1 person buys. So that one buyer costs all of it.' : `${v} people buy. Share ${F('B', w.CPC * n)} between the ${v} buyers.`}`;
    },
    C_AV: (w) => {
      const n = w.CVR % 1 ? 1000 : 100;
      const v = Math.round((w.CVR * n) / 100);
      return `Pretend you got ${N(n)} clicks. ${v === 1 ? '1 person buys' : v + ' people buy'}, and each buyer costs ${F('B', w.CPA)}, so you spend ${F('B', w.CPA * v)}. Share that between the ${N(n)} clicks.`;
    },
    M_CR: (w) => `Pretend 1,000 people see the ad. ${N(w.CTR * 10)} of them click, and each click costs ${F('B', w.CPC)}. The total is the CPM.`,
    C_MR: (w) => `Pretend 1,000 people see the ad. That costs ${F('B', w.CPM)}, and ${N(w.CTR * 10)} of them click. Share the money between those clicks.`,
    R_IK: (w) => `${N(w.I)} people saw the ad and ${N(w.K)} clicked. If only 100 people saw it, how many would click?`,
    R_KV: (w) => `${N(w.K)} people clicked and ${N(w.V)} bought. If only 100 people clicked, how many would buy?`,
    C_BK: (w) => `You paid ${F('B', w.B)} and got ${N(w.K)} clicks. CPC means cost <b>per</b> click, and “per” means divide. Share the money between the clicks.`,
    M_BI: (w) => `Put the views in bags of 1,000. That makes ${N(w.I / 1000)} bags. CPM means cost <b>per</b> 1,000 impressions, so share ${F('B', w.B)} between the bags.`,
    A_BV: (w) => `You paid ${F('B', w.B)} and got ${N(w.V)} buyers. CPA means cost <b>per</b> conversion, and “per” means divide. Share the money between the buyers.`,
    S_OA: (w) => `You put in ${F('B', w.CPA)} and an order worth ${F('B', w.AOV)} comes back. How many times bigger is it?`
  };

  const GOAL = {
    I: 'impressions: how many times the ad is seen',
    K: 'clicks: how many people tap the ad',
    V: 'conversions: how many people buy',
    B: 'the cost (budget): how much money is spent',
    CTR: 'CTR: out of every 100 people who see the ad, how many click',
    CVR: 'CVR: out of every 100 people who click, how many buy',
    CPM: 'CPM: the price of 1,000 impressions',
    CPC: 'CPC: the price of one click',
    CPA: 'CPA: the price of one conversion (one buyer)',
    ROAS: 'ROAS: how many times your money comes back',
    X: 'a difference: the bigger number of conversions minus the smaller one',
    T: 'days: how long the money must be spent to reach the target'
  };

  const FX = [
    ['CPM = Cost ÷ Impressions × 1000', 'Impressions = Cost ÷ CPM × 1000', 'Cost = Impressions × CPM ÷ 1000'],
    ['CPC = Cost ÷ Clicks', 'Clicks = Cost ÷ CPC', 'Cost = Clicks × CPC'],
    ['CPA = Cost ÷ Conversions', 'Conversions = Cost ÷ CPA', 'Cost = Conversions × CPA'],
    ['CTR = Clicks ÷ Impressions × 100', 'Impressions = Clicks ÷ CTR', 'Clicks = Impressions × CTR'],
    ['CVR = Conversions ÷ Clicks × 100', 'Clicks = Conversions ÷ CVR', 'Conversions = Clicks × CVR'],
    ['ROAS = Revenue ÷ Cost', 'Cost = Revenue ÷ ROAS', 'Revenue = Cost × ROAS']
  ];

  const FX2 = [
    ['CPA = CPC ÷ CVR', 'CVR = CPC ÷ CPA', 'CPC = CPA × CVR'],
    ['CPM = CPC × CTR × 1000', 'CPC = CPM ÷ CTR ÷ 1000', 'CTR = CPM ÷ CPC ÷ 1000'],
    ['ROAS = Order value ÷ CPA', 'CPA = Order value ÷ ROAS', 'Order value = CPA × ROAS']
  ];

  const PAIR = [
    ['CVR', 'Clicks + Conversions'],
    ['CTR', 'Impressions + Clicks'],
    ['CPC', 'Cost + Clicks'],
    ['CPA', 'Cost + Conversions'],
    ['CPM', 'Cost + Impressions'],
    ['ROAS', 'Cost + Revenue']
  ];

  const ACT = [
    ['buy', 'sales', 'sale'],
    ['sign up', 'sign-ups', 'sign-up'],
    ['book', 'bookings', 'booking'],
    ['order', 'orders', 'order'],
    ['install the app', 'installs', 'install']
  ];

  Object.assign(AM, {
    pick, N, cap, int, NAME, money, pct, F, R, STAGE, LV, T,
    CTRS, CVRS, world, BIZ, PLAT, ASK, WHY, GOAL, FX, FX2, PAIR, ACT
  });
})((window.AdMetrics = window.AdMetrics || {}));
