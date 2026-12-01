import { invoiceFor, invoiceMonths } from "../lib/cartao";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  incomeByMember,
  leftover,
  monthTotalsByMember,
  occurrenceForMonth,
  rebalanceShares,
} from "../lib/calculos";
import { groupCategories } from "../lib/categorias";
import { memberColor } from "../lib/cores";
import { clampDay } from "../lib/datas";
import { computeShares } from "../lib/divisao";

export const StoreContext = createContext(null);

export const THEME_STORAGE_KEY = `casal-financas-theme`;

export const ENTITY_BY_COLLECTION = {
  incomes: `income`,
  bills: `bill`,
  billOccurrences: `billOccurrence`,
  expenses: `expense`,
  categories: `category`,
  goals: `goal`,
  goalMovements: `goalMovement`,
  limits: `limit`,
  cards: `card`,
  cardPurchases: `cardPurchase`,
};

export const newId = () => crypto.randomUUID().replace(/-/g, ``).slice(0, 20);

export const nowISO = () => new Date().toISOString();

export const DAY_MS = 864e5;

export function itemLabel(e) {
  return String(e.name ?? e.description ?? ``);
}

export function diffFields(e, t) {
  let n = {};
  for (let r of Object.keys(t))
    [`updatedAt`, `updatedBy`, `rev`].includes(r) ||
      (JSON.stringify(e[r]) !== JSON.stringify(t[r]) &&
        (n[r] = {
          from: e[r] ?? null,
          to: t[r] ?? null,
        }));
  return JSON.parse(JSON.stringify(n));
}

export function useStoreActions(e, t, n) {
  let r = e.household.memberIds,
    i = useCallback(
      (t, n, r, i = null) => ({
        id: `${n.id}_${n.rev}`,
        entity: ENTITY_BY_COLLECTION[t],
        entityId: n.id,
        entityLabel: itemLabel(n),
        action: r,
        by: e.me,
        at: n.updatedAt,
        changes: i,
        meta: null,
      }),
      [e.me],
    ),
    a = useCallback(
      (n, r, a = newId(), opts) => {
        let o = nowISO(),
          s = {
            ...r,
            id: a,
            createdBy: e.me,
            createdAt: o,
            updatedBy: e.me,
            updatedAt: o,
            rev: 1,
            deletedAt: null,
            deletedBy: null,
          };
        t.create(n, s, i(n, s, `create`), opts);
        return s;
      },
      [t, i, e.me],
    ),
    o = useCallback(
      (n, r, a, o = `update`) => {
        let s = e[n].find((e) => e.id === r);
        if (!s) return;
        let c = {
            ...s,
            ...a,
            updatedBy: e.me,
            updatedAt: nowISO(),
            rev: s.rev + 1,
          },
          l = diffFields(s, c);
        t.update(n, s, a, i(n, c, o, l));
      },
      [t, i, e],
    ),
    s = useCallback(
      (t, n) =>
        o(
          t,
          n,
          {
            deletedAt: nowISO(),
            deletedBy: e.me,
          },
          `delete`,
        ),
      [o, e.me],
    ),
    c = useCallback(
      (e, t) =>
        o(
          e,
          t,
          {
            deletedAt: null,
            deletedBy: null,
          },
          `restore`,
        ),
      [o],
    ),
    l = useCallback(
      (n, r, i) =>
        t.log({
          id: `month_${newId()}`,
          entity: `month`,
          entityId: `month`,
          entityLabel: n,
          action: r,
          by: e.me,
          at: nowISO(),
          changes: null,
          meta: i,
        }),
      [t, e.me],
    ),
    u = useCallback(
      (n) =>
        t.setPrefs({
          ...e.prefs,
          ...n,
        }),
      [t, e.prefs],
    ),
    d = useCallback((n) => t.setMyColor(e.me, n), [t, e.me]);
  const myColor = memberColor(
    e.household.memberColors,
    e.me,
    Math.max(0, r.indexOf(e.me)),
  ).key;
  useEffect(() => {
    // etiquetas e barras de cada pessoa usam a cor dela
    let t = document.documentElement.style;
    r.slice(0, 2).forEach((uid, i) => {
      const c = memberColor(e.household.memberColors, uid, i);
      t.setProperty(i === 0 ? `--a-bg` : `--b-bg`, c.hex);
      t.setProperty(i === 0 ? `--a-fg` : `--b-fg`, c.fg);
    });
  }, [e.household.memberColors, r]);
  useEffect(() => {
    // o tema do app é a cor de quem está usando
    document.documentElement.dataset.theme = myColor;
    const topo = getComputedStyle(document.documentElement)
      .getPropertyValue(`--bg-top`)
      .trim();
    if (topo)
      document
        .querySelector(`meta[name="theme-color"]`)
        ?.setAttribute(`content`, topo);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, myColor);
    } catch {}
  }, [myColor]);
  // Cobranças que já tentamos criar nesta sessão. Sem isso, se o servidor recusar
  // (ex.: a cobrança já existe lá, ou foi apagada de vez), o app tenta de novo sem parar.
  const triedOccurrences = useRef(new Set());
  let f = useCallback(
    (t) => {
      // Só cria cobranças com dados do servidor: a cópia local pode estar
      // desatualizada e as cobranças já existirem (o servidor recusaria).
      if (n.serverSynced === false) return;
      const atualizar = o; // dentro do laço, "o" é a cobrança do mês
      let n2 = incomeByMember({
        members: r,
        incomes: e.incomes.filter((e) => e.month === t),
      });
      for (let i of e.bills) {
        if (i.deletedAt) continue;
        let o = occurrenceForMonth(i, t),
          s = `${i.id}_${t}`;
        // mês em que a conta foi excluída "só neste mês" e já saiu da lixeira
        if ((i.skipMonths ?? []).includes(t)) continue;
        // quem paga saiu do lar? não dá para dividir: pula em vez de quebrar a tela
        if (i.payer !== `both` && !r.includes(i.payer)) continue;
        if (
          o &&
          // já existe cobrança desta conta neste mês? (por id OU por conta+mês:
          // algumas foram gravadas com outro id e o servidor recusaria a duplicata)
          !e.billOccurrences.some(
            (occ) => occ.id === s || (occ.billId === i.id && occ.month === t),
          ) &&
          !triedOccurrences.current.has(s)
        ) {
          triedOccurrences.current.add(s);
          a(
            `billOccurrences`,
            {
              billId: i.id,
              month: t,
              name: i.name,
              categoryId: i.categoryId,
              payer: i.payer,
              split: i.split,
              sources: i.sources ?? null,
              viaCard: i.viaCard ?? null,
              amountCents: i.amountCents,
              shares: computeShares(i.amountCents, i.payer, i.split, r, n2),
              installmentNumber: o.installmentNumber,
              installmentTotal: i.installments?.total ?? null,
              dueDate: clampDay(t, i.dueDay),
              status: `pending`,
              paidAt: null,
              paidBy: null,
              clonedFrom: null,
            },
            s,
            {
              silent: true,
              // recusado (ex.: a cobrança deste mês já existiu e foi apagada):
              // a conta passa a pular este mês, para não tentar de novo a cada abertura
              onError: (err, info) => {
                if (err?.code !== `permission-denied`) return;
                // o outro celular criou a mesma cobrança antes: está tudo certo
                if (info?.existe) return;
                const meses = new Set(i.skipMonths ?? []);
                if (meses.has(t)) return;
                meses.add(t);
                atualizar(`bills`, i.id, { skipMonths: [...meses].sort() });
              },
            },
          );
        }
      }
    },
    [a, o, r, e.bills, e.billOccurrences, e.incomes, n.serverSynced],
  );
  // Divisão "por renda": acompanha as entradas do mês. Só com dados do servidor,
  // nunca em conta já paga e uma tentativa por valor (senão regrava sem parar).
  const triedIncomeSplit = useRef(new Set());
  useEffect(() => {
    if (n.serverSynced === false) return;
    for (let t of e.billOccurrences) {
      if (
        t.deletedAt ||
        t.status === `paid` ||
        t.payer !== `both` ||
        t.split?.mode !== `income`
      )
        continue;
      let n = incomeByMember({
          members: r,
          incomes: e.incomes.filter((e) => e.month === t.month),
        }),
        i = computeShares(t.amountCents, `both`, t.split, r, n);
      const chave = `${t.id}:${JSON.stringify(i)}`;
      if (
        JSON.stringify(i) !== JSON.stringify(t.shares) &&
        !triedIncomeSplit.current.has(chave)
      ) {
        triedIncomeSplit.current.add(chave);
        o(`billOccurrences`, t.id, {
          shares: i,
        });
      }
    }
  }, [e.incomes, e.billOccurrences, r, o, n.serverSynced]);
  // Fatura do cartão = uma conta do mês, criada e atualizada sozinha a partir
  // das compras (só com dados do servidor, e uma tentativa por valor)
  const triedInvoices = useRef(new Set());
  useEffect(() => {
    if (n.serverSynced === false) return;
    for (const card of e.cards ?? []) {
      if (card.deletedAt) continue;
      const meses = new Set(invoiceMonths(card, e.cardPurchases ?? [], e.billOccurrences));
      for (const occ of e.billOccurrences)
        if (occ.cardId === card.id && !occ.deletedAt) meses.add(occ.month);
      for (const mes of meses) {
        const id = `fatura_${card.id}_${mes}`;
        const f = invoiceFor(
          card,
          e.cardPurchases ?? [],
          mes,
          r,
          incomeByMember({ members: r, incomes: e.incomes.filter((i) => i.month === mes) }),
          e.billOccurrences,
        );
        const occ = e.billOccurrences.find((o) => o.id === id);
        const pagantes = Object.entries(f.shares).filter(([, v]) => v > 0);
        const payer = pagantes.length === 1 ? pagantes[0][0] : `both`;
        const chave = `${id}:${f.total}:${JSON.stringify(f.shares)}:${occ?.deletedAt ?? ``}`;
        if (triedInvoices.current.has(chave)) continue;
        if (!occ) {
          if (f.total <= 0) continue;
          triedInvoices.current.add(chave);
          a(
            `billOccurrences`,
            {
              billId: null,
              cardId: card.id,
              month: mes,
              name: `Fatura ${card.name}`,
              categoryId: `cat-cartao`,
              payer,
              split: null,
              sources: null,
              amountCents: f.total,
              shares: f.shares,
              installmentNumber: null,
              installmentTotal: null,
              dueDate: f.dueDate,
              status: `pending`,
              paidAt: null,
              paidBy: null,
              clonedFrom: null,
            },
            id,
            { silent: true },
          );
        } else if (occ.status === `pending`) {
          if (f.total <= 0 && !occ.deletedAt) {
            triedInvoices.current.add(chave);
            s(`billOccurrences`, id);
          } else if (
            f.total > 0 &&
            (occ.deletedAt ||
              occ.amountCents !== f.total ||
              JSON.stringify(occ.shares) !== JSON.stringify(f.shares) ||
              occ.name !== `Fatura ${card.name}` ||
              occ.dueDate !== f.dueDate)
          ) {
            triedInvoices.current.add(chave);
            o(`billOccurrences`, id, {
              amountCents: f.total,
              shares: f.shares,
              payer,
              name: `Fatura ${card.name}`,
              dueDate: f.dueDate,
              ...(occ.deletedAt ? { deletedAt: null, deletedBy: null } : {}),
            });
          }
        }
      }
    }
  }, [e.cards, e.cardPurchases, e.billOccurrences, e.incomes, r, a, o, s, n.serverSynced]);
  const triedCategories = useRef(new Set());
  useEffect(() => {
    if (n.serverSynced === false) return;
    let t = groupCategories(e.categories);
    for (let e of t.create) {
      if (triedCategories.current.has(e.id)) continue;
      triedCategories.current.add(e.id);
      a(
        `categories`,
        {
          name: e.name,
          icon: e.icon,
          group: e.group,
          archived: false,
        },
        e.id,
      );
    }
    for (let e of t.update) {
      const k = `${e.id}:${JSON.stringify(e.patch)}`;
      if (triedCategories.current.has(k)) continue;
      triedCategories.current.add(k);
      o(`categories`, e.id, e.patch);
    }
  }, [e.categories, a, o, n.serverSynced]);
  // Apaga de vez o que está há mais de 30 dias na lixeira. Só depois de
  // sincronizar com o servidor (a cópia local pode ter itens que já foram
  // apagados lá) e uma vez por item nesta sessão.
  const triedHardDelete = useRef(new Set());
  useEffect(() => {
    if (n.serverSynced === false) return;
    let limite = Date.now() - 30 * DAY_MS;
    const pular = new Map();
    for (let r of Object.keys(ENTITY_BY_COLLECTION))
      for (let i of e[r]) {
        let k = `${r}/${i.id}`;
        if (
          i.deletedAt &&
          new Date(i.deletedAt).getTime() < limite &&
          !triedHardDelete.current.has(k)
        ) {
          triedHardDelete.current.add(k);
          if (r === `billOccurrences` && i.billId) {
            const conta = e.bills.find((b) => b.id === i.billId && !b.deletedAt);
            if (conta && occurrenceForMonth(conta, i.month)) {
              const meses = pular.get(conta.id) ?? new Set(conta.skipMonths ?? []);
              meses.add(i.month);
              pular.set(conta.id, meses);
            }
          }
          t.hardDelete(r, i.id);
        }
      }
    // a conta recorrente lembra os meses excluídos, para o mês não voltar
    for (const [id, meses] of pular) {
      const conta = e.bills.find((b) => b.id === id);
      const novos = [...meses].sort();
      if (JSON.stringify(novos) !== JSON.stringify([...(conta.skipMonths ?? [])].sort()))
        o(`bills`, id, { skipMonths: novos });
    }
  }, [e, t, n.serverSynced, o]);
  const setHouseholdName = useCallback(
    (nome) => t.setHouseholdName?.(nome),
    [t],
  );
  return {
    state: e,
    members: r,
    create: a,
    update: o,
    remove: s,
    restore: c,
    ensureMonth: f,
    monthData: useCallback(
      (t) => ({
        month: t,
        members: r,
        incomes: e.incomes.filter((e) => e.month === t),
        // contas pagas no cartão não somam aqui: já entram na fatura
        bills: e.billOccurrences.filter((e) => e.month === t && !e.viaCard),
        expenses: e.expenses
          .filter((e) => e.month === t)
          .map((e) => ({
            ...e,
            day: e.date,
          })),
        goalMovements: e.goalMovements.filter((e) => e.month === t),
        goals: e.goals
          .filter((e) => !e.deletedAt && e.status === `active`)
          .map((e) => ({
            id: e.id,
            monthlyPlanCents: e.monthlyPlanCents,
            startMonth: e.startMonth,
            targetMonth: e.targetMonth,
            owner: e.owner,
            split: e.split,
          })),
      }),
      [r, e],
    ),
    logEvent: l,
    setPrefs: u,
    setMyColor: d,
    setHouseholdName,
    receipts: useMemo(
      () => ({
        put: t.putReceipt,
        get: t.getReceipt,
        remove: t.deleteReceipt,
      }),
      [t],
    ),
    comments: useMemo(
      () => ({
        add: (n, r) =>
          t.addComment({
            id: newId(),
            entityId: n.id,
            entityLabel: n.label,
            page: n.page,
            month: n.month,
            text: r.trim().slice(0, 500),
            by: e.me,
            at: nowISO(),
          }),
        remove: t.deleteComment,
      }),
      [t, e.me],
    ),
    extras: n,
  };
}

export function useStore() {
  let e = useContext(StoreContext);
  if (!e) throw Error(`useStore fora do StoreProvider`);
  return e;
}

export function useMemberName() {
  let { state } = useStore();
  return useMemo(
    () => (t) =>
      t === `both` ? `Os dois` : (state.household.memberNames[t] ?? `?`),
    [state.household.memberNames],
  );
}

export function useMonthData(e) {
  let { monthData, ensureMonth, members } = useStore();
  useEffect(() => ensureMonth(e), [ensureMonth, e]);
  return useMemo(() => {
    let n = monthData(e),
      i = monthTotalsByMember(n, `forecast`),
      a = monthTotalsByMember(n, `actual`),
      o = incomeByMember(n),
      s = Object.fromEntries(members.map((e) => [e, i.person[e].cash]));
    return {
      data: n,
      forecast: i,
      actual: a,
      incomes: o,
      available: {
        couple: leftover(i.couple),
        ...Object.fromEntries(members.map((e) => [e, leftover(i.person[e])])),
      },
      preview: (e, t = {}) =>
        Object.entries(rebalanceShares(s, e, t)).map(([e, t]) => ({
          uid: e,
          ...t,
        })),
    };
  }, [monthData, e, members]);
}
