import { describe, expect, it } from "vitest";
import { csvCell } from "../src/lib/csv";
import { buildIcs, escapeIcs, compactDate } from "../src/lib/lembrete";

describe("CSV sem fórmula", () => {
  it("neutraliza = + - @", () => {
    expect(csvCell(`=HYPERLINK("x")`)).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell(`+1`)).toBe(`"'+1"`);
    expect(csvCell(`-1`)).toBe(`"'-1"`);
    expect(csvCell(`@SUM(A1)`)).toBe(`"'@SUM(A1)"`);
  });
  it("texto e números normais ficam iguais", () => {
    expect(csvCell(`Mercado`)).toBe(`"Mercado"`);
    expect(csvCell(-150)).toBe(`"-150"`);
    expect(csvCell(null)).toBe(`""`);
  });
});

describe("lembrete .ics sem injeção", () => {
  it("data fora do formato não entra", () => {
    expect(compactDate(`2026-12-10`)).toBe(`20261210`);
    expect(compactDate(`2026-12-10-\r\nURL:https://evil.example`)).toBe(``);
  });
  it("CR e LF viram texto escapado", () => {
    expect(escapeIcs(`Luz\rX-INJ:1`)).toBe(`Luz\\nX-INJ:1`);
    expect(escapeIcs(`a\r\nb`)).toBe(`a\\nb`);
  });
  it("arquivo não ganha linhas do parceiro", () => {
    const ics = buildIcs(
      { title: `Vence: Luz\rURL:https://evil.example`, details: `x`, day: `2026-12-10-\r\nBEGIN:VALARM`, repeat: null },
      `o1`,
    );
    const linhas = ics.split(`\r\n`);
    expect(linhas.some((l) => l.startsWith(`URL:`))).toBe(false);
    expect(linhas.filter((l) => l === `BEGIN:VALARM`).length).toBe(1);
    expect(ics.includes(`\r`) && ics.replace(/\r\n/g, ``).includes(`\r`)).toBe(false);
  });
});

import { receiptSafe } from "../src/lib/comprovante";
describe("comprovante só imagem/PDF", () => {
  it("aceita data: do mesmo tipo", () => {
    expect(receiptSafe({ mime: "image/jpeg", dataUrl: "data:image/jpeg;base64,AAAA" })).toBe(true);
    expect(receiptSafe({ mime: "application/pdf", dataUrl: "data:application/pdf;base64,AAAA" })).toBe(true);
  });
  it("recusa link e tipo trocado", () => {
    expect(receiptSafe({ mime: "image/jpeg", dataUrl: "https://evil.example/x" })).toBe(false);
    expect(receiptSafe({ mime: "image/jpeg", dataUrl: "javascript:alert(1)" })).toBe(false);
    expect(receiptSafe({ mime: "image/jpeg", dataUrl: "data:text/html;base64,AAAA" })).toBe(false);
    expect(receiptSafe(null)).toBe(false);
  });
});
