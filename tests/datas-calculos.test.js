import { describe, expect, it } from "vitest";
import {
  goalBalance,
  goalPlan,
  goalStatus,
  occurrenceForMonth,
  percentChange,
  weeklyBudget,
} from "../src/lib/calculos";
import { addDays, addMonths, clampDay, daysInMonth, weeksOfMonth } from "../src/lib/datas";

describe("datas", () => {
  it("soma meses atravessando o ano", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("sabe quantos dias tem o mês (inclusive bissexto)", () => {
    expect(daysInMonth("2028-02")).toBe(29);
    expect(daysInMonth("2026-02")).toBe(28);
  });

  it("vencimento dia 31 cai no último dia do mês", () => {
    expect(clampDay("2026-02", 31)).toBe("2026-02-28");
  });

  it("soma dias atravessando o mês", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
  });

  it("semanas de segunda a domingo (dezembro/2026)", () => {
    expect(weeksOfMonth("2026-12").map((w) => [w.firstDay, w.lastDay])).toEqual([
      [1, 6],
      [7, 13],
      [14, 20],
      [21, 27],
      [28, 31],
    ]);
  });

  it("pedaço curto no começo e no fim entra na semana vizinha (novembro/2026)", () => {
    expect(weeksOfMonth("2026-11").map((w) => [w.firstDay, w.lastDay])).toEqual([
      [1, 8],
      [9, 15],
      [16, 22],
      [23, 30],
    ]);
  });
});

describe("orçamento semanal", () => {
  it("divide o que sobra pelas semanas que faltam", () => {
    const gastos = [
      { day: "2026-12-05", amountCents: 10000 }, // semana passada
      { day: "2026-12-22", amountCents: 4000 }, // esta semana
    ];
    const r = weeklyBudget(100000, "2026-12", "2026-12-23", gastos);
    expect(r.index).toBe(4);
    expect(r.canSpend).toBe(45000); // (1000 - 100) / 2 semanas
    expect(r.spent).toBe(4000);
    expect(r.remaining).toBe(41000);
  });
});

describe("contas e metas", () => {
  it("parcelado aparece só nos meses das parcelas", () => {
    const conta = { startMonth: "2026-10", installments: { start: 1, total: 3 } };
    expect(occurrenceForMonth(conta, "2026-12")).toEqual({ installmentNumber: 3 });
    expect(occurrenceForMonth(conta, "2027-01")).toBeNull();
    expect(occurrenceForMonth(conta, "2026-09")).toBeNull();
  });

  it("conta fixa repete até o mês final", () => {
    const conta = { startMonth: "2026-01", endMonth: "2026-06", recurring: true };
    expect(occurrenceForMonth(conta, "2026-06")).toEqual({ installmentNumber: null });
    expect(occurrenceForMonth(conta, "2026-07")).toBeNull();
  });

  it("saldo da meta: depósitos menos retiradas, ignorando a lixeira", () => {
    expect(
      goalBalance([
        { kind: "deposit", amountCents: 1000 },
        { kind: "spend", amountCents: 300 },
        { kind: "deposit", amountCents: 999, deletedAt: "2026-11-01" },
      ]),
    ).toBe(700);
  });

  it("plano da meta e situação", () => {
    expect(goalPlan(120000, 20000, "2026-12", "2027-03").monthly).toBe(25000);
    expect(goalStatus(1000, 1000, "2026-12", "2026-12", null)).toBe("reached");
    expect(goalStatus(1000, 0, "2026-12", "2026-01", null)).toBe("no-deadline");
  });

  it("variação percentual em relação ao mês anterior", () => {
    expect(percentChange(1000, 876)).toBe(-12);
    expect(percentChange(0, 500)).toBeNull();
  });
});
