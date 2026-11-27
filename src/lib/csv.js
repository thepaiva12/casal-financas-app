// Uma célula de CSV. Texto que começa com = + - @ (ou tab/CR) vira fórmula no
// Excel/Sheets; o prefixo ' faz a planilha mostrar como texto.
export const csvCell = (item) => {
  let s = String(item ?? ``);
  if (typeof item === `string` && /^[=+\-@\t\r]/.test(s)) s = `'` + s;
  return `"${s.replace(/"/g, `""`)}"`;
};
