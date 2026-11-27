export const SplitError = class extends Error {};

export function splitAmount(e, t, n, r = {}) {
  let [i, a] = n;
  if ((assertValidAmount(e), a === undefined))
    return {
      [i]: e,
    };
  if (t.mode === `fixed`) {
    let n = t.fixed?.[i] ?? 0,
      r = t.fixed?.[a] ?? 0;
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0)
      throw new SplitError(`Valores fixos inválidos`);
    if (n + r !== e)
      throw new SplitError(
        `A soma dos valores fixos tem que ser igual ao valor total`,
      );
    return {
      [i]: n,
      [a]: r,
    };
  }
  if (t.mode === `income`) {
    let t = r[i] ?? 0,
      n = r[a] ?? 0;
    if (t + n > 0) {
      let r = Math.floor((e * n) / (t + n));
      return {
        [i]: e - r,
        [a]: r,
      };
    }
  }
  let o = Math.floor(e / 2);
  return {
    [i]: e - o,
    [a]: o,
  };
}

export function computeShares(e, t, n, r, i = {}) {
  if (t === `both`)
    return splitAmount(
      e,
      n ?? {
        mode: `equal`,
      },
      r,
      i,
    );
  if (!r.includes(t)) throw new SplitError(`Quem paga não é membro do lar`);
  return {
    [t]: e,
  };
}

export function assertValidAmount(e) {
  if (!Number.isSafeInteger(e) || e < 0)
    throw new SplitError(`Valor inválido: ${e}`);
}
