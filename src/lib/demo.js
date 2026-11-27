import { firebaseConfigured } from "../firebase";
import { DEFAULT_PREFS } from "../store/padroes";
import { DAILY_CATEGORY_ID, DEFAULT_CATEGORIES } from "./categorias";
import { addMonths, clampDay, dayOfMonth, monthOf, toISODate } from "./datas";
import { incomeByMember, occurrenceForMonth } from "./calculos";
import { computeShares } from "./divisao";

export const DEMO_FLAG_KEY = `casal-financas-teste`;

export function enableDemoFromUrl() {
  if (location.pathname === `/teste` || location.pathname === `/demo`) {
    try {
      localStorage.setItem(DEMO_FLAG_KEY, `1`);
    } catch {}
    history.replaceState(null, ``, `/`);
    demoForced = true;
  }
}

export let demoForced = false;

export function isDemoMode() {
  if (demoForced) return true;
  try {
    return localStorage.getItem(DEMO_FLAG_KEY) === `1`;
  } catch {
    return false;
  }
}

export function exitDemo() {
  try {
    localStorage.removeItem(DEMO_FLAG_KEY);
  } catch {}
  location.replace(`/`);
}

export function useLocalStore() {
  return !firebaseConfigured || isDemoMode();
}

function buildDemoState() {
  let e = toISODate(new Date()),
    t = monthOf(e),
    n = addMonths(t, -1),
    r = `bruno`,
    i = new Date().toISOString(),
    a = 0,
    o = (e = `ana`) => ({
      id: `demo${++a}`,
      createdBy: e,
      createdAt: i,
      updatedBy: e,
      updatedAt: i,
      rev: 1,
      deletedAt: null,
      deletedBy: null,
    }),
    s = (n) => dayOfMonth(t, Math.min(n, Number(e.slice(8, 10)))),
    c = DEFAULT_CATEGORIES.map((e) => ({
      ...o(),
      id: e.id,
      name: e.name,
      icon: e.icon,
      group: e.group,
      archived: false,
    }));
  return {
    me: `ana`,
    household: {
      id: `demo`,
      name: `Casa Ana e Bruno`,
      memberIds: [`ana`, r],
      memberNames: {
        ana: `Ana`,
        [r]: `Bruno`,
      },
    },
    history: [],
    comments: [],
    prefs: {
      theme: `bw`,
      weeklySplit: true,
    },
    categories: c,
    incomes: [
      {
        ...o(),
        month: t,
        uid: `ana`,
        kind: `salary`,
        description: `Salário`,
        amountCents: 4e5,
        date: dayOfMonth(t, 5),
      },
      {
        ...o(),
        month: t,
        uid: `ana`,
        kind: `freelance`,
        description: `Freela site`,
        amountCents: 12e4,
        date: dayOfMonth(t, 10),
      },
      {
        ...o(r),
        month: t,
        uid: r,
        kind: `salary`,
        description: `Salário`,
        amountCents: 35e4,
        date: dayOfMonth(t, 5),
      },
      {
        ...o(r),
        month: t,
        uid: r,
        kind: `freelance`,
        description: `Freela vídeo`,
        amountCents: 8e4,
        date: dayOfMonth(t, 8),
      },
      {
        ...o(r),
        month: t,
        uid: r,
        kind: `freelance`,
        description: `Freela foto`,
        amountCents: 5e4,
        date: dayOfMonth(t, 12),
      },
    ],
    bills: [
      {
        ...o(),
        name: `Aluguel`,
        categoryId: `cat-home`,
        payer: `both`,
        split: {
          mode: `income`,
        },
        sources: {
          ana: `salary`,
          [r]: `salary`,
        },
        amountCents: 2e5,
        dueDay: 5,
        recurring: true,
        installments: null,
        startMonth: t,
        endMonth: null,
      },
      {
        ...o(r),
        name: `Geladeira`,
        categoryId: `cat-refrigerator`,
        payer: r,
        split: null,
        sources: null,
        amountCents: 35e3,
        dueDay: 15,
        recurring: false,
        installments: {
          total: 10,
          start: 4,
        },
        startMonth: t,
        endMonth: null,
      },
      {
        ...o(),
        name: `Internet`,
        categoryId: `cat-plug`,
        payer: `ana`,
        split: null,
        sources: {
          ana: `freelance`,
        },
        amountCents: 12e3,
        dueDay: 20,
        recurring: true,
        installments: null,
        startMonth: t,
        endMonth: null,
      },
      {
        ...o(),
        name: `Luz`,
        categoryId: `cat-plug`,
        payer: `both`,
        split: {
          mode: `equal`,
        },
        sources: null,
        amountCents: 23e3,
        dueDay: 25,
        recurring: true,
        installments: null,
        startMonth: t,
        endMonth: null,
      },
      {
        ...o(),
        name: `Dízimo`,
        categoryId: `cat-church`,
        payer: `both`,
        split: {
          mode: `fixed`,
          fixed: {
            ana: 52e3,
            [r]: 48e3,
          },
        },
        sources: {
          ana: `freelance`,
          [r]: `freelance`,
        },
        amountCents: 1e5,
        dueDay: 10,
        recurring: true,
        installments: null,
        startMonth: t,
        endMonth: null,
      },
      {
        ...o(r),
        name: `Empréstimo banco`,
        categoryId: `cat-landmark`,
        payer: r,
        split: null,
        sources: null,
        amountCents: 42e3,
        dueDay: 28,
        recurring: false,
        installments: {
          total: 24,
          start: 7,
        },
        startMonth: t,
        endMonth: null,
      },
    ],
    billOccurrences: [],
    // cartão de exemplo: compras que caem na fatura deste mês e dos próximos
    cards: [
      {
        ...o(),
        id: `card-nubank`,
        name: `Nubank`,
        closingDay: 3,
        dueDay: 10,
        limitCents: 5e5,
        owner: `ana`,
      },
    ],
    cardPurchases: [
      {
        ...o(),
        id: `cp-tv`,
        cardId: `card-nubank`,
        description: `TV da sala`,
        amountCents: 24e4,
        installments: 10,
        date: dayOfMonth(addMonths(t, -2), 15),
        firstDueMonth: addMonths(t, -1),
        payer: `both`,
        split: { mode: `equal` },
        spentBy: `ana`,
        categoryId: `cat-cartao`,
      },
      {
        ...o(`bruno`),
        id: `cp-tenis`,
        cardId: `card-nubank`,
        description: `Tênis de corrida`,
        amountCents: 45e3,
        installments: 3,
        date: dayOfMonth(n, 20),
        firstDueMonth: t,
        payer: `bruno`,
        split: null,
        spentBy: `bruno`,
        categoryId: `cat-cartao`,
      },
      {
        ...o(),
        id: `cp-farmacia`,
        cardId: `card-nubank`,
        description: `Farmácia`,
        amountCents: 8990,
        installments: 1,
        date: dayOfMonth(n, 28),
        firstDueMonth: t,
        payer: `ana`,
        split: null,
        spentBy: `ana`,
        categoryId: `cat-cartao`,
      },
    ],
    limits: [
      {
        ...o(),
        id: `group:non-essential`,
        target: `group:non-essential`,
        amountCents: 5e4,
      },
      {
        ...o(),
        id: `group:daily`,
        target: `group:daily`,
        amountCents: 15e4,
      },
    ],
    expenses: [
      {
        ...o(r),
        amountCents: 12e3,
        description: `Mercado`,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: r,
        kind: `household`,
        shares: {
          ana: 6e3,
          [r]: 6e3,
        },
        date: s(15),
        month: t,
        fundedByGoal: null,
      },
      {
        ...o(),
        amountCents: 4500,
        description: `Lanche`,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: `ana`,
        kind: `personal`,
        shares: {
          ana: 4500,
        },
        date: s(15),
        month: t,
        fundedByGoal: null,
      },
      {
        ...o(r),
        amountCents: 2e4,
        description: `Gasolina`,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: r,
        kind: `personal`,
        shares: {
          [r]: 2e4,
        },
        date: s(14),
        month: t,
        fundedByGoal: null,
      },
      {
        ...o(),
        amountCents: 8990,
        description: `Farmácia`,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: `ana`,
        kind: `personal`,
        shares: {
          ana: 8990,
        },
        date: s(9),
        month: t,
        fundedByGoal: null,
      },
      {
        ...o(r),
        amountCents: 31e3,
        description: `Mercado do mês`,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: r,
        kind: `household`,
        shares: {
          ana: 15500,
          [r]: 15500,
        },
        date: s(3),
        month: t,
        fundedByGoal: null,
      },
      {
        ...o(),
        amountCents: 6500,
        description: `Uber`,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: `ana`,
        kind: `personal`,
        shares: {
          ana: 6500,
        },
        date: s(7),
        month: t,
        fundedByGoal: null,
      },
    ],
    goals: [
      {
        ...o(),
        id: `goal-tenis`,
        name: `Tênis novo`,
        icon: `footprints`,
        targetCents: 6e4,
        targetMonth: addMonths(t, 2),
        startMonth: addMonths(t, -3),
        owner: `ana`,
        split: null,
        monthlyPlanCents: 5e3,
        status: `active`,
      },
      {
        ...o(),
        id: `goal-viagem`,
        name: `Viagem de aniversário`,
        icon: `plane`,
        targetCents: 5e5,
        targetMonth: addMonths(t, 5),
        startMonth: addMonths(t, -4),
        owner: `both`,
        split: {
          mode: `equal`,
        },
        monthlyPlanCents: 3e4,
        status: `active`,
      },
      {
        ...o(),
        id: `goal-reserva`,
        name: `Reserva de emergência`,
        icon: `shield`,
        targetCents: 1e6,
        targetMonth: null,
        startMonth: addMonths(t, -6),
        owner: `both`,
        split: {
          mode: `income`,
        },
        monthlyPlanCents: 3e4,
        status: `active`,
      },
    ],
    goalMovements: [
      {
        ...o(),
        goalId: `goal-tenis`,
        kind: `deposit`,
        amountCents: 45e3,
        shares: {
          ana: 45e3,
        },
        date: dayOfMonth(n, 20),
        month: n,
        expenseId: null,
      },
      {
        ...o(),
        goalId: `goal-viagem`,
        kind: `deposit`,
        amountCents: 16e4,
        shares: {
          ana: 8e4,
          [r]: 8e4,
        },
        date: dayOfMonth(n, 20),
        month: n,
        expenseId: null,
      },
      {
        ...o(),
        goalId: `goal-reserva`,
        kind: `deposit`,
        amountCents: 16e4,
        shares: {
          ana: 85e3,
          [r]: 75e3,
        },
        date: dayOfMonth(n, 20),
        month: n,
        expenseId: null,
      },
    ],
  };
}

export const DEMO_STORAGE_KEY = `casal-financas-demo-v1`;

export function loadDemoState() {
  try {
    let e = localStorage.getItem(DEMO_STORAGE_KEY);
    if (e) {
      let t = JSON.parse(e),
        n = {
          limits: [],
          comments: [],
          cards: [],
          cardPurchases: [],
          ...t,
          prefs: {
            ...DEFAULT_PREFS,
            ...t.prefs,
          },
        };
      if (!n.categories.some((e) => e.id === `cat-dia-a-dia`)) {
        n.categories = [
          ...n.categories,
          createDemoState().categories.find((e) => e.id === DAILY_CATEGORY_ID),
        ];
      }
      return n;
    }
  } catch {}
  return createDemoState();
}

// true quando a pessoa acabou de entrar na demonstração (link /teste ou /demo)
export function enteredDemoNow() {
  return demoForced;
}

// Demonstração começa com algumas contas do mês já pagas,
// para as abas "Pagas" e "A vencer" terem o que mostrar.
const DEMO_PAID_BILLS = [`Internet`, `Dízimo`, `Geladeira`];

export function createDemoState() {
  const state = buildDemoState();
  const members = state.household.memberIds;
  const now = new Date().toISOString();
  const month = monthOf(toISODate(new Date()));
  const incomes = incomeByMember({
    members,
    incomes: state.incomes.filter((inc) => inc.month === month),
  });
  for (const bill of state.bills.filter((b) =>
    DEMO_PAID_BILLS.includes(b.name),
  )) {
    const occ = occurrenceForMonth(bill, month);
    if (!occ) continue;
    state.billOccurrences.push({
      id: `${bill.id}_${month}`,
      createdBy: bill.createdBy,
      createdAt: now,
      updatedBy: bill.payer === `both` ? members[0] : bill.payer,
      updatedAt: now,
      rev: 2,
      deletedAt: null,
      deletedBy: null,
      billId: bill.id,
      month,
      name: bill.name,
      categoryId: bill.categoryId,
      payer: bill.payer,
      split: bill.split,
      sources: bill.sources ?? null,
      amountCents: bill.amountCents,
      shares: computeShares(
        bill.amountCents,
        bill.payer,
        bill.split,
        members,
        incomes,
      ),
      installmentNumber: occ.installmentNumber,
      installmentTotal: bill.installments?.total ?? null,
      dueDate: clampDay(month, bill.dueDay),
      status: `paid`,
      paidAt: now,
      paidBy: bill.payer === `both` ? members[0] : bill.payer,
      clonedFrom: null,
    });
  }
  return state;
}
