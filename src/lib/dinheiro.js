export const currencyFormatter = new Intl.NumberFormat(`pt-BR`, {
  style: `currency`,
  currency: `BRL`,
});

export function formatMoney(e) {
  return currencyFormatter.format(e / 100);
}

export function parseMoney(e) {
  let t = e.replace(/R\$\s?/i, ``).trim();
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null;
  let [n, r = ``] = t.replace(/\./g, ``).split(`,`),
    i = Number(n) * 100 + Number(r.padEnd(2, `0`));
  return Number.isSafeInteger(i) && i > 0 ? i : null;
}

export function sumValues(e) {
  return Object.values(e).reduce((e, t) => e + t, 0);
}

export function parseBankAmount(e) {
  let t = e
      .trim()
      .replace(/R\$\s?/i, ``)
      .replace(/\s/g, ``),
    n = false;
  if (
    (/^\(.*\)$/.test(t) && ((n = true), (t = t.slice(1, -1))),
    t.startsWith(`-`)
      ? ((n = !n), (t = t.slice(1)))
      : t.startsWith(`+`) && (t = t.slice(1)),
    !/^\d[\d.,]*$/.test(t))
  )
    return null;
  let r = t.lastIndexOf(`,`) > t.lastIndexOf(`.`) ? `,` : `.`,
    i = t.lastIndexOf(r),
    a = t,
    o = ``;
  if (i >= 0 && t.length - i - 1 <= 2) {
    a = t.slice(0, i);
    o = t.slice(i + 1);
  }
  a = a.replace(/[.,]/g, ``);
  let s = Number(a || `0`) * 100 + Number(o.padEnd(2, `0`) || `0`);
  // valor absurdo (fora do inteiro seguro) não vira centavos imprecisos
  return Number.isSafeInteger(s) ? (n ? -s : s) : null;
}
