// Indicadores de saúde financeira: reserva de emergência e regra 50/30/20.
import { addMonths } from "./datas";

// Custo fixo do mês: média das contas dos últimos 3 meses (só meses com contas)
export function fixedMonthlyCost(billOccurrences, month) {
  const totais = [0, -1, -2]
    .map((d) => addMonths(month, d))
    .map((m) =>
      billOccurrences
        .filter((o) => o.month === m && !o.deletedAt && !o.viaCard)
        .reduce((t, o) => t + o.amountCents, 0),
    )
    .filter((v) => v > 0);
  if (!totais.length) return 0;
  return Math.round(totais.reduce((a, b) => a + b, 0) / totais.length);
}

// A meta que é a reserva: marcada como reserva ou com "reserva" no nome
export function findReserveGoal(goals) {
  const ativas = goals.filter((g) => !g.deletedAt && g.status !== `archived`);
  return (
    ativas.find((g) => g.isReserve) ??
    ativas.find((g) => /reserva/i.test(g.name ?? ``)) ??
    null
  );
}

// Quantos meses de custo fixo a reserva cobre (recomendado: 3 a 6)
export function emergencyReserve(balance, monthlyCost, targetMonths = 6) {
  const months = monthlyCost > 0 ? balance / monthlyCost : 0;
  const target = monthlyCost * targetMonths;
  return {
    months: Math.floor(months * 10) / 10,
    target,
    missing: Math.max(0, target - balance),
    level:
      monthlyCost <= 0
        ? `sem-custo`
        : months >= targetMonths
          ? `otimo`
          : months >= 3
            ? `bom`
            : months >= 1
              ? `baixo`
              : `critico`,
  };
}

// Regra 50/30/20 sobre as entradas do mês.
// Necessidades = essenciais + dívidas · Desejos = não essenciais + dia a dia (inclui cartão)
// Futuro = investimento + o que foi guardado em metas
export const RULE_PARTS = [
  { key: `needs`, label: `Necessidades`, ideal: 50, max: true, groups: [`essential`, `debt`] },
  { key: `wants`, label: `Desejos`, ideal: 30, max: true, groups: [`non-essential`, `daily`] },
  { key: `future`, label: `Futuro`, ideal: 20, max: false, groups: [`investment`] },
];
export function rule503020(incomes, byGroup, goalsSaved = 0) {
  return RULE_PARTS.map((p) => {
    const cents =
      p.groups.reduce((t, g) => t + (byGroup[g] ?? 0), 0) +
      (p.key === `future` ? goalsSaved : 0);
    const pct = incomes > 0 ? Math.round((cents / incomes) * 100) : 0;
    const ok = p.max ? pct <= p.ideal : pct >= p.ideal;
    return { ...p, cents, pct, ok, idealCents: Math.round((incomes * p.ideal) / 100) };
  });
}
