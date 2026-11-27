import { describe, expect, it } from "vitest";
import { budgetRule, emergencyReserve, findReserveGoal, fixedMonthlyCost, rule503020 } from "../src/lib/saude";

describe("reserva de emergência", () => {
  const occ = (month, c, extra = {}) => ({ month, amountCents: c, ...extra });
  it("custo fixo é a média dos últimos 3 meses com contas", () => {
    const o = [occ("2026-12", 300000), occ("2026-11", 200000), occ("2026-10", 100000), occ("2026-09", 999999), occ("2026-12", 50000, { deletedAt: "x" })];
    expect(fixedMonthlyCost(o, "2026-12")).toBe(200000);
    expect(fixedMonthlyCost([occ("2026-12", 300000)], "2026-12")).toBe(300000);
    expect(fixedMonthlyCost([], "2026-12")).toBe(0);
  });
  it("quantos meses a reserva cobre e quanto falta para 6 meses", () => {
    expect(emergencyReserve(600000, 200000)).toMatchObject({ months: 3, target: 1200000, missing: 600000, level: "bom" });
    expect(emergencyReserve(1300000, 200000).level).toBe("otimo");
    expect(emergencyReserve(100000, 200000).level).toBe("critico");
    expect(emergencyReserve(500000, 0).level).toBe("sem-custo");
  });
  it("acha a meta da reserva (marcada ou pelo nome)", () => {
    expect(findReserveGoal([{ id: 1, name: "Viagem" }, { id: 2, name: "Reserva de emergência" }]).id).toBe(2);
    expect(findReserveGoal([{ id: 1, name: "Colchão", isReserve: true }, { id: 2, name: "Reserva" }]).id).toBe(1);
    expect(findReserveGoal([{ id: 1, name: "Reserva", deletedAt: "x" }])).toBeNull();
  });
});

describe("regra 50/30/20", () => {
  it("separa necessidades, desejos e futuro sobre as entradas", () => {
    const r = rule503020(1000000, { essential: 400000, debt: 100000, "non-essential": 100000, daily: 150000, investment: 50000 }, 100000);
    expect(r.map((p) => [p.key, p.pct, p.ok])).toEqual([["needs", 50, true], ["wants", 25, true], ["future", 15, false]]);
    expect(r[2].idealCents).toBe(200000);
  });
  it("sem entradas os percentuais ficam zerados", () => {
    expect(rule503020(0, { essential: 1000 }).map((p) => p.pct)).toEqual([0, 0, 0]);
  });
});

describe("regra 50/20/20/10 (com dízimos e ofertas)", () => {
  it("separa dízimos e ofertas em 10% e desejos em até 20%", () => {
    const r = budgetRule(1000000, { essential: 450000, "non-essential": 100000, daily: 120000, investment: 100000, giving: 100000 }, 50000, "50202010");
    expect(r.map((p) => [p.key, p.pct, p.ok])).toEqual([
      ["needs", 45, true],
      ["wants", 22, false],
      ["future", 15, false],
      ["giving", 10, true],
    ]);
  });
  it("na 50/30/20 o dízimo conta como futuro", () => {
    const r = budgetRule(100000, { giving: 10000, investment: 10000 }, 0, "503020");
    expect(r.find((p) => p.key === "future").pct).toBe(20);
  });
});
