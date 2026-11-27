import { describe, expect, it } from "vitest";
import { weeklyPlan } from "../src/lib/calculos";
import { weeksOfMonth } from "../src/lib/datas";

describe("plano semanal", () => {
  const mes = "2026-12";
  const semanas = weeksOfMonth(mes);
  const gastos = [
    { day: "2026-12-01", amountCents: 10000 },
    { day: `2026-12-${String(semanas[1].firstDay).padStart(2, "0")}`, amountCents: 90000 },
    { day: "2026-11-30", amountCents: 5000 },
  ];

  it("divide o disponível pelas semanas e soma os gastos de cada uma", () => {
    const p = weeklyPlan(305500, mes, gastos, "2026-11-26");
    expect(p.weeks).toHaveLength(semanas.length);
    expect(p.perWeek).toBe(Math.floor(305500 / semanas.length));
    expect(p.weeks[0].spent).toBe(10000);
    expect(p.weeks[1].spent).toBe(90000);
    expect(p.spentMonth).toBe(100000);
    expect(p.current).toBeNull();
  });

  it("marca a semana atual e o estouro", () => {
    const p = weeklyPlan(100000, mes, gastos, "2026-12-01");
    expect(p.current.index).toBe(1);
    expect(p.weeks[1].over).toBe(true);
  });

  it("disponível negativo não sugere valor negativo", () => {
    expect(weeklyPlan(-5000, mes, [], "2026-12-01").perWeek).toBe(0);
  });
});
