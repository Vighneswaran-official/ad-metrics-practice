(function (AM) {
  'use strict';

  /**
   * Safely evaluate a number or arithmetic expression typed in the answer box.
   * Supports +, -, *, /, (), %, ₹, commas, ×, ÷, −, and numeric x multiplication.
   */
  function evalAns(raw, asPct) {
    const s = raw
      .replace(/[₹,\s]|rs\.?/gi, '')
      .replace(/×|(?<=[\d)%])x(?=[\d(+-])/gi, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-');

    if (!s) return null;
    if (asPct && /^[+-]?\d*\.?\d+%$/.test(s)) {
      return { val: Number(s.slice(0, -1)), expr: false };
    }
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
      return { val: Number(s), expr: false };
    }

    const t = s.match(/\d*\.?\d+(?:e[+-]?\d+)?|[+\-*/()%]/gi);
    if (!t || t.join('').length !== s.length) return { err: 1 };

    let i = 0;
    const prim = () => {
      if (t[i] === '(') {
        i++;
        const v = expr();
        if (t[i] !== ')') return NaN;
        i++;
        return v;
      }
      const tok = t[i++];
      if (!tok || !/^\d*\.?\d+(?:e[+-]?\d+)?$/i.test(tok) || tok === '.') return NaN;
      return Number(tok);
    };

    const fac = () => {
      let sign = 1;
      while (t[i] === '+' || t[i] === '-') {
        if (t[i] === '-') sign = -sign;
        i++;
      }
      let v = sign * prim();
      while (t[i] === '%') {
        v /= 100;
        i++;
      }
      return v;
    };

    const term = () => {
      let v = fac();
      while (t[i] === '*' || t[i] === '/') {
        const op = t[i++];
        const r = fac();
        v = op === '*' ? v * r : v / r;
      }
      return v;
    };

    const expr = () => {
      let v = term();
      while (t[i] === '+' || t[i] === '-') {
        const op = t[i++];
        const r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    };

    const v = expr();
    if (i !== t.length) return { err: 1 };
    return Number.isFinite(v) ? { val: v, expr: true } : { err: 2 };
  }

  const cleanNum = (v) => String(Number(v.toPrecision(12)));

  Object.assign(AM, { evalAns, cleanNum });
})((window.AdMetrics = window.AdMetrics || {}));
