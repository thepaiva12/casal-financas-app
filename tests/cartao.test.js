import { describe, expect, it } from "vitest";
import { committedLimit, firstDueMonth, installmentAmounts, installmentFor, invoiceFor, invoiceMonths } from "../src/lib/cartao";

describe("cartão de crédito", () => {
  it("compra antes do fechamento cai na fatura do mês; depois, na seguinte", () => {
    // fecha dia 5, vence dia 12 do mesmo mês
    expect(firstDueMonth("2026-11-03", 5, 12)).toBe("2026-11");
    expect(firstDueMonth("2026-11-05", 5, 12)).toBe("2026-12");
    // fecha dia 25, vence dia 5 do mês seguinte
    expect(firstDueMonth("2026-11-20", 25, 5)).toBe("2026-12");
    expect(firstDueMonth("2026-11-26", 25, 5)).toBe("2027-01");
    expect(firstDueMonth("2026-12-28", 25, 5)).toBe("2027-02");
  });
  it("parcelas somam o total e o centavo vai na primeira", () => {
    expect(installmentAmounts(1000, 3)).toEqual([334, 333, 333]);
    expect(installmentAmounts(500, 1)).toEqual([500]);
  });
  const compra = { id: "p1", cardId: "c1", amountCents: 90000, installments: 3, firstDueMonth: "2026-12", payer: "a", split: null };
  it("parcela de cada mês", () => {
    expect(installmentFor(compra, "2026-11")).toBeNull();
    expect(installmentFor(compra, "2027-01")).toEqual({ number: 2, total: 3, amount: 30000 });
    expect(installmentFor(compra, "2027-03")).toBeNull();
    expect(installmentFor({ ...compra, deletedAt: "x" }, "2026-12")).toBeNull();
  });
  it("fatura soma as parcelas do mês e divide entre as pessoas", () => {
    const card = { id: "c1", dueDay: 10 };
    const casa = { id: "p2", cardId: "c1", amountCents: 20000, installments: 1, firstDueMonth: "2027-01", payer: "both", split: { mode: "equal" } };
    const outro = { ...casa, id: "p3", cardId: "c2" };
    const f = invoiceFor(card, [compra, casa, outro], "2027-01", ["a", "b"]);
    expect(f.total).toBe(50000);
    expect(f.shares).toEqual({ a: 40000, b: 10000 });
    expect(f.dueDate).toBe("2027-01-10");
    expect(f.items.map((i) => i.number)).toEqual([2, 1]);
    expect(invoiceMonths(card, [compra, casa])).toEqual(["2026-12", "2027-01", "2027-02"]);
  });
  it("limite comprometido conta só o que ainda vai vencer", () => {
    const card = { id: "c1" };
    expect(committedLimit(card, [compra], "2026-12")).toBe(90000);
    expect(committedLimit(card, [compra], "2026-12", true)).toBe(60000);
    expect(committedLimit(card, [compra], "2027-02", true)).toBe(0);
  });
});

describe("conta paga no cartão", () => {
  const card = { id: "c1", closingDay: 3, dueDay: 10 };
  const netflix = { id: "b1_2026-12", name: "Netflix", viaCard: "c1", dueDate: "2026-12-15", amountCents: 5590, payer: "a", shares: { a: 5590 } };
  it("entra na fatura do mês em que a fatura vence", () => {
    // vence dia 15/12, depois do fechamento (3) -> fatura de janeiro
    const f = invoiceFor(card, [], "2027-01", ["a"], {}, [netflix]);
    expect(f.total).toBe(5590);
    expect(f.items[0].purchase.fromBill).toBe(true);
    expect(invoiceFor(card, [], "2026-12", ["a"], {}, [netflix]).total).toBe(0);
    expect(invoiceMonths(card, [], [netflix])).toEqual(["2027-01"]);
  });
  it("conta no limite comprometido e ignora contas de outro cartão ou apagadas", () => {
    expect(committedLimit(card, [], "2026-12", false, [netflix])).toBe(5590);
    expect(committedLimit(card, [], "2026-12", false, [{ ...netflix, viaCard: "c2" }, { ...netflix, deletedAt: "x" }])).toBe(0);
  });
});
