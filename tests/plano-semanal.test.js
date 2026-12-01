import { describe, expect, it } from "vitest";
import { weekOverspend, weeklyPlan } from "../src/lib/calculos";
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

  it("o aviso da semana usa a mesma conta do painel", () => {
    // R$ 1.000 em dezembro (5 semanas = R$ 200 cada); semana 1 gastou R$ 400; na semana 2, R$ 180.
    // A conta antiga do aviso dava (1000 − 400) ÷ 4 = R$ 150 e avisava; o painel não.
    const dia2 = `2026-12-${String(semanas[1].firstDay).padStart(2, "0")}`;
    const lista = [
      { day: "2026-12-01", amountCents: 40000 },
      { day: dia2, amountCents: 18000 },
    ];
    const p = weeklyPlan(100000, mes, lista, dia2);
    // painel: R$ 180 cabe nos R$ 200 → sem aviso
    expect(18000 <= p.perWeek).toBe(true);
    expect(weekOverspend(p, 100000)).toEqual({ over: 0, index: 2 });
    // passou do valor da semana do painel → avisa quanto passou
    const p2 = weeklyPlan(100000, mes, [{ day: dia2, amountCents: p.perWeek + 500 }], dia2);
    expect(weekOverspend(p2, 100000)).toEqual({ over: 500, index: 2 });
  });

  it("sem dinheiro disponível ou fora do mês, não avisa", () => {
    expect(weekOverspend(weeklyPlan(-5000, mes, gastos, "2026-12-01"), -5000).over).toBe(0);
    expect(weekOverspend(weeklyPlan(100000, mes, gastos, "2026-11-26"), 100000).over).toBe(0);
  });
});
