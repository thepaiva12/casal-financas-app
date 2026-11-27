// Cartão de crédito: em qual fatura cai cada compra, valor das parcelas e limite usado.
import { addMonths, clampDay, dayNumber, monthOf, monthsBetween } from "./datas";
import { computeShares } from "./divisao";

// Mês em que a 1ª parcela é PAGA (mês de vencimento da fatura).
// Compra no dia do fechamento ou depois vai para a fatura seguinte.
export function firstDueMonth(purchaseDate, closingDay, dueDay) {
  const mesCompra = monthOf(purchaseDate);
  const fechaEm =
    dayNumber(purchaseDate) >= closingDay ? addMonths(mesCompra, 1) : mesCompra;
  return dueDay <= closingDay ? addMonths(fechaEm, 1) : fechaEm;
}

// Divide o total em n parcelas; o centavo que sobra vai na 1ª
export function installmentAmounts(total, n) {
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? total - base * (n - 1) : base));
}

// Parcela da compra que vence no mês (ou null)
export function installmentFor(purchase, month) {
  if (purchase.deletedAt) return null;
  const k = monthsBetween(purchase.firstDueMonth, month);
  const n = purchase.installments ?? 1;
  if (k < 0 || k >= n) return null;
  return { number: k + 1, total: n, amount: installmentAmounts(purchase.amountCents, n)[k] };
}

// Fatura do cartão no mês: itens, total e a parte de cada pessoa
export function invoiceFor(card, purchases, month, members, incomes = {}) {
  const items = [];
  const shares = {};
  for (const p of purchases) {
    if (p.cardId !== card.id) continue;
    const parcela = installmentFor(p, month);
    if (!parcela) continue;
    items.push({ purchase: p, ...parcela });
    const s = computeShares(parcela.amount, p.payer, p.split, members, incomes);
    for (const [uid, v] of Object.entries(s)) shares[uid] = (shares[uid] ?? 0) + v;
  }
  const total = items.reduce((t, i) => t + i.amount, 0);
  return {
    month,
    items,
    total,
    shares,
    dueDate: clampDay(month, card.dueDay),
  };
}

// Meses que têm alguma parcela deste cartão
export function invoiceMonths(card, purchases) {
  const meses = new Set();
  for (const p of purchases) {
    if (p.cardId !== card.id || p.deletedAt) continue;
    for (let k = 0; k < (p.installments ?? 1); k++) meses.add(addMonths(p.firstDueMonth, k));
  }
  return [...meses].sort();
}

// Limite comprometido: parcelas que ainda vão vencer (a partir do mês atual;
// a fatura do mês atual sai da conta quando estiver paga)
export function committedLimit(card, purchases, currentMonth, currentPaid = false) {
  let total = 0;
  for (const p of purchases) {
    if (p.cardId !== card.id || p.deletedAt) continue;
    const parcelas = installmentAmounts(p.amountCents, p.installments ?? 1);
    parcelas.forEach((v, k) => {
      const m = addMonths(p.firstDueMonth, k);
      if (m > currentMonth || (m === currentMonth && !currentPaid)) total += v;
    });
  }
  return total;
}
