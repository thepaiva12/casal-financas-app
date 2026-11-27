import { describe, expect, it } from "vitest";
import { personBreakdown } from "../src/lib/calculos";

const conta = (cents, sources = null) => ({ shares: { ana: cents }, sources });

describe("sobra por pessoa", () => {
  it("só freela no mês: as contas do salário saem do freela", () => {
    const r = personBreakdown(
      {
        incomes: [{ uid: "ana", kind: "freelance", amountCents: 462000 }],
        bills: [conta(283300)],
      },
      "ana",
    );
    expect(r.salary.left).toBe(0);
    expect(r.freelance.left).toBe(462000 - 283300);
  });

  it("com salário e freela, mantém a fonte escolhida", () => {
    const r = personBreakdown(
      {
        incomes: [
          { uid: "ana", kind: "salary", amountCents: 100000 },
          { uid: "ana", kind: "freelance", amountCents: 50000 },
        ],
        bills: [conta(150000)],
      },
      "ana",
    );
    expect(r.salary.left).toBe(-50000);
    expect(r.freelance.left).toBe(50000);
  });

  it("sem nenhuma entrada, continua negativo no salário", () => {
    const r = personBreakdown({ incomes: [], bills: [conta(1000)] }, "ana");
    expect(r.salary.left).toBe(-1000);
  });
});
