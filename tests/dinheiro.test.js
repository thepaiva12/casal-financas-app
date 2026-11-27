import { describe, expect, it } from "vitest";
import { formatMoney, parseBankAmount, parseMoney } from "../src/lib/dinheiro";

describe("dinheiro", () => {
  it("formata centavos em reais", () => {
    expect(formatMoney(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
  });

  it("lê o valor digitado pelo usuário", () => {
    expect(parseMoney("500,00")).toBe(50000);
    expect(parseMoney("1.234,5")).toBe(123450);
    expect(parseMoney("R$ 12")).toBe(1200);
    expect(parseMoney("0")).toBeNull(); // zero não vale
    expect(parseMoney("12,345")).toBeNull(); // 3 casas não vale
    expect(parseMoney("abc")).toBeNull();
  });

  it("lê valores de extrato bancário (vírgula ou ponto, negativos)", () => {
    expect(parseBankAmount("-1.234,56")).toBe(-123456);
    expect(parseBankAmount("1,234.56")).toBe(123456);
    expect(parseBankAmount("(50,00)")).toBe(-5000);
    expect(parseBankAmount("+10")).toBe(1000);
    expect(parseBankAmount("texto")).toBeNull();
  });
});
