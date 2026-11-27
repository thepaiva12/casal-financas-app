import { describe, expect, it } from "vitest";
import { computeShares, splitAmount, SplitError } from "../src/lib/divisao";

const casal = ["ana", "esposa"];

describe("divisão de valores", () => {
  it("divide igual e o centavo ímpar fica com a primeira pessoa", () => {
    expect(splitAmount(1001, { mode: "equal" }, casal)).toEqual({ ana: 501, esposa: 500 });
  });

  it("divide proporcional ao salário", () => {
    // Ana ganha 3x mais: paga 3/4
    const r = splitAmount(10000, { mode: "income" }, casal, { ana: 300000, esposa: 100000 });
    expect(r).toEqual({ ana: 7500, esposa: 2500 });
    expect(r.ana + r.esposa).toBe(10000);
  });

  it("valores fixos precisam somar o total", () => {
    expect(splitAmount(1000, { mode: "fixed", fixed: { ana: 700, esposa: 300 } }, casal)).toEqual({ ana: 700, esposa: 300 });
    expect(() => splitAmount(1000, { mode: "fixed", fixed: { ana: 700, esposa: 200 } }, casal)).toThrow(SplitError);
  });

  it("quem paga sozinho fica com tudo; quem não é do lar dá erro", () => {
    expect(computeShares(5000, "esposa", null, casal)).toEqual({ esposa: 5000 });
    expect(() => computeShares(5000, "intruso", null, casal)).toThrow(SplitError);
  });

  it("recusa valor negativo ou quebrado", () => {
    expect(() => splitAmount(-1, { mode: "equal" }, casal)).toThrow(SplitError);
    expect(() => splitAmount(1.5, { mode: "equal" }, casal)).toThrow(SplitError);
  });

  it("lar com uma pessoa só: tudo para ela", () => {
    expect(splitAmount(999, { mode: "equal" }, ["ana"])).toEqual({ ana: 999 });
  });
});
