import { describe, expect, it } from "vitest";
import { monthTotalsByMember } from "../src/lib/calculos";
import { parseBankAmount } from "../src/lib/dinheiro";

describe("reserva mensal da meta", () => {
  const meta = { id: "g", monthlyPlanCents: 5000, owner: "a", split: null, startMonth: "2026-08", targetMonth: "2026-12" };
  const mes = (m) => ({ month: m, members: ["a"], incomes: [], bills: [], expenses: [], goalMovements: [], goals: [meta] });
  it("não reserva antes do início da meta", () => {
    expect(monthTotalsByMember(mes("2026-07"), "forecast").couple.goals).toBe(0);
  });
  it("reserva durante a meta", () => {
    expect(monthTotalsByMember(mes("2026-10"), "forecast").couple.goals).toBe(5000);
  });
  it("não reserva depois do prazo", () => {
    expect(monthTotalsByMember(mes("2027-01"), "forecast").couple.goals).toBe(0);
  });
});

describe("valor do extrato", () => {
  it("lê valores normais", () => {
    expect(parseBankAmount("-1.234,56")).toBe(-123456);
    expect(parseBankAmount("R$ 50,00")).toBe(5000);
  });
  it("recusa valor absurdo em vez de gerar centavos imprecisos", () => {
    expect(parseBankAmount("99999999999999999999,99")).toBeNull();
  });
});

describe("metas não mexem no caixa", () => {
  it("caixa = entradas − contas − gastos, mesmo com plano de meta", () => {
    const meta = { id: "g", monthlyPlanCents: 5000, owner: "a", split: null, startMonth: "2026-08", targetMonth: "2026-12" };
    const m = { month: "2026-10", members: ["a"], incomes: [{ uid: "a", amountCents: 10000 }], bills: [{ shares: { a: 3000 }, status: "pending" }], expenses: [{ shares: { a: 1000 } }], goalMovements: [], goals: [meta] };
    const t = monthTotalsByMember(m, "forecast").couple;
    expect(t.goals).toBe(5000);
    expect(t.cash).toBe(6000);
  });
});

import { planCopy } from "../src/features/copiarMes";
describe("copiar mês no modo substituir", () => {
  it("não apaga a fatura do cartão do mês de destino", () => {
    const occ = (id, extra = {}) => ({ id, billId: id.split(`_`)[0], month: `2026-12`, name: id, amountCents: 1000, payer: `a`, split: null, shares: { a: 1000 }, dueDate: `2026-12-10`, status: `pending`, ...extra });
    const r = planCopy({
      members: [`a`],
      to: `2026-12`,
      mode: `replace`,
      include: { incomes: false, bills: true },
      sourceIncomes: [],
      targetIncomes: [],
      bills: [],
      sourceOccurrences: [occ(`luz_2026-11`, { month: `2026-11`, dueDate: `2026-11-10` })],
      targetOccurrences: [occ(`velha_2026-12`), occ(`fatura_c1_2026-12`, { billId: null, cardId: `c1`, status: `paid` })],
    });
    expect(r.removeOccurrences).toEqual([`velha_2026-12`]);
  });
});
