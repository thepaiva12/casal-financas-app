import { dayNumber, daysInMonth, monthsBetween, weeksOfMonth } from "./datas";
import { sumValues } from "./dinheiro";
import { computeShares } from "./divisao";

export const PERSONAL_INCOME_KINDS = [`salary`, `freelance`];

export const notDeleted = (e) => e.filter((e) => !e.deletedAt);

export function incomeByMember(e) {
  let t = Object.fromEntries(e.members.map((e) => [e, 0]));
  for (let n of notDeleted(e.incomes))
    t[n.uid] = (t[n.uid] ?? 0) + n.amountCents;
  return t;
}

export function monthTotalsByMember(e, t) {
  let n = () => ({
      incomes: 0,
      bills: 0,
      goals: 0,
      expenses: 0,
      cash: 0,
    }),
    r = Object.fromEntries(e.members.map((e) => [e, n()])),
    i = (e, t, n = 1) => {
      for (let [i, a] of Object.entries(t)) {
        let t = r[i];
        if (t) {
          t[e] += n * a;
        }
      }
    };
  i(`incomes`, incomeByMember(e));
  for (let n of notDeleted(e.bills))
    (t === `forecast` || n.status === `paid`) && i(`bills`, n.shares);
  for (let t of notDeleted(e.expenses))
    t.fundedByGoal || i(`expenses`, t.shares);
  i(`goals`, goalBalancesByMember(e, t));
  for (let e of Object.values(r))
    // Metas não mexem no caixa (decisão do casal): caixa = entradas − contas − gastos
    e.cash = e.incomes - e.bills - e.expenses;
  let a = n();
  for (let e of Object.values(r)) for (let t of Object.keys(a)) a[t] += e[t];
  return {
    couple: a,
    person: r,
  };
}

export function goalBalancesByMember(e, t) {
  let n = {},
    r = incomeByMember(e),
    i = notDeleted(e.goalMovements);
  for (let a of e.goals) {
    let o = {};
    for (let e of i.filter((e) => e.goalId === a.id)) {
      let t = e.kind === `deposit` ? 1 : e.kind === `return` ? -1 : 0;
      for (let [n, r] of Object.entries(e.shares)) o[n] = (o[n] ?? 0) + t * r;
    }
    let s = o;
    if (
      t === `forecast` &&
      a.monthlyPlanCents &&
      // a reserva mensal só vale entre o mês de início e o prazo da meta
      !(e.month && a.startMonth && e.month < a.startMonth) &&
      !(e.month && a.targetMonth && e.month > a.targetMonth) &&
      a.monthlyPlanCents > sumValues(o)
    ) {
      s = computeShares(a.monthlyPlanCents, a.owner, a.split, e.members, r);
    }
    for (let [e, t] of Object.entries(s)) n[e] = (n[e] ?? 0) + t;
  }
  return n;
}

export function personBreakdown(e, t, n) {
  let r = {
    salary: {
      incomes: 0,
      bills: 0,
      other: 0,
      left: 0,
    },
    freelance: {
      incomes: 0,
      bills: 0,
      other: 0,
      left: 0,
    },
  };
  for (let n of notDeleted(e.incomes))
    n.uid === t && (r[n.kind ?? `salary`].incomes += n.amountCents);
  for (let i of notDeleted(e.bills)) {
    if (i === n) continue;
    let e = i.shares[t];
    if (e) {
      r[i.sources?.[t] ?? `salary`].bills += e;
    }
  }
  for (let i of notDeleted(e.expenses ?? [])) {
    if (i === n || i.fundedByGoal) continue;
    let e = i.shares[t];
    if (e) {
      r[i.sources?.[t] ?? `salary`].other += e;
    }
  }
  // Metas não descontam da sobra (o guardado é o que já está na conta)
  // Se no mês a pessoa só tem um tipo de entrada (ex.: só freela),
  // o que estava marcado para sair do outro tipo sai deste.
  for (let [semEntrada, comEntrada] of [
    [`salary`, `freelance`],
    [`freelance`, `salary`],
  ]) {
    let a = r[semEntrada],
      b = r[comEntrada];
    if (a.incomes === 0 && b.incomes > 0 && (a.bills || a.other)) {
      b.bills += a.bills;
      b.other += a.other;
      a.bills = 0;
      a.other = 0;
    }
  }
  for (let e of PERSONAL_INCOME_KINDS)
    r[e].left = r[e].incomes - r[e].bills - r[e].other;
  return r;
}

export function rebalanceShares(e, t, n = {}) {
  let r = {};
  for (let i of Object.keys(e)) {
    let a = (t[i] ?? 0) - (n[i] ?? 0),
      o = e[i] - a;
    if (a !== 0) {
      r[i] = {
        before: e[i],
        impact: a,
        after: o,
        negative: o < 0,
      };
    }
  }
  return r;
}

export function occurrenceForMonth(e, t) {
  let n = monthsBetween(e.startMonth, t);
  if (n < 0 || (e.endMonth && monthsBetween(e.endMonth, t) > 0)) return null;
  if (e.installments) {
    let t = e.installments.start + n;
    return t <= e.installments.total
      ? {
          installmentNumber: t,
        }
      : null;
  }
  return e.recurring || n === 0
    ? {
        installmentNumber: null,
      }
    : null;
}

export function nextInstallment(e, t) {
  return e === null || t === null ? null : e >= t ? `end` : e + 1;
}

export function weeklyBudget(e, t, n, r) {
  let i = dayNumber(n),
    a = weeksOfMonth(t),
    o = a.findIndex((e) => i >= e.firstDay && i <= e.lastDay),
    s = a[o],
    c = r.filter((e) => e.day.startsWith(t)),
    l = c
      .filter((e) => dayNumber(e.day) < s.firstDay)
      .reduce((e, t) => e + t.amountCents, 0),
    u = c
      .filter(
        (e) => dayNumber(e.day) >= s.firstDay && dayNumber(e.day) <= s.lastDay,
      )
      .reduce((e, t) => e + t.amountCents, 0),
    d = a.length - o,
    f = e - l,
    p = d === 1 ? f : Math.floor(f / d),
    m = p > 0 ? Math.round((u / p) * 100) : u > 0 ? 100 : 0;
  return {
    index: o + 1,
    weeks: a.length,
    firstDay: s.firstDay,
    lastDay: s.lastDay,
    canSpend: p,
    spent: u,
    remaining: p - u,
    percent: m,
  };
}

// Plano semanal: disponível do mês dividido igualmente pelas semanas,
// com o quanto já foi gasto (gastos) em cada semana.
export function weeklyPlan(available, month, expenses, todayISO) {
  const weeks = weeksOfMonth(month);
  const doMes = expenses.filter((e) => e.day.startsWith(month));
  const hoje = todayISO.startsWith(month) ? dayNumber(todayISO) : null;
  const perWeek = weeks.length ? Math.floor(Math.max(available, 0) / weeks.length) : 0;
  const lista = weeks.map((w, i) => {
    const spent = doMes
      .filter((e) => dayNumber(e.day) >= w.firstDay && dayNumber(e.day) <= w.lastDay)
      .reduce((t, e) => t + e.amountCents, 0);
    return {
      index: i + 1,
      firstDay: w.firstDay,
      lastDay: w.lastDay,
      spent,
      over: spent > perWeek,
      current: hoje !== null && hoje >= w.firstDay && hoje <= w.lastDay,
    };
  });
  return {
    perWeek,
    weeks: lista,
    spentMonth: doMes.reduce((t, e) => t + e.amountCents, 0),
    current: lista.find((w) => w.current) ?? null,
  };
}

// Aviso "passaram do valor da semana": a mesma conta do painel (weeklyPlan).
// Sem dinheiro disponível ou fora do mês, não avisa.
export function weekOverspend(plan, available) {
  const atual = plan?.current;
  if (!atual || available <= 0) return { over: 0, index: atual?.index ?? null };
  return { over: Math.max(0, atual.spent - plan.perWeek), index: atual.index };
}

export function leftover(e) {
  return e.incomes - e.bills;
}

export function goalBalance(e) {
  return notDeleted(e).reduce(
    (e, t) => e + (t.kind === `deposit` ? t.amountCents : -t.amountCents),
    0,
  );
}

export function isValidInstallment(e, t) {
  return Number.isSafeInteger(t) && t > 0 && t <= e;
}

export function goalPlan(e, t, n, r) {
  let i = Math.max(0, e - t),
    a = Math.max(1, monthsBetween(n, r) + 1),
    o = Math.ceil(i / a);
  return {
    monthly: o,
    weekly: Math.round((o * 7) / daysInMonth(n)),
    monthsLeft: a,
  };
}

export function goalStatus(e, t, n, r, i) {
  if (t >= e) return `reached`;
  if (!i) return `no-deadline`;
  let a = monthsBetween(n, i) + 1,
    o = Math.min(a, Math.max(0, monthsBetween(n, r)));
  return t < Math.floor((e * o) / a) ? `behind` : `on-track`;
}

export function percentChange(e, t) {
  return e === 0 ? null : Math.round(((t - e) / Math.abs(e)) * 100);
}
