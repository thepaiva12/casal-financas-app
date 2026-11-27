import { ChevronRight as ChevronRightIcon, CreditCard as CreditCardIcon } from "lucide-react";
import { Link } from "react-router";
import { MemberTag, Money } from "../components/ui";
import { committedLimit, invoiceFor } from "../lib/cartao";
import { monthLabel, monthOf, today } from "../lib/datas";
import { useMonth } from "../store/mes";
import { useStore } from "../store/store";

// Resumo dos cartões no Painel: fatura do mês escolhido e limite livre
export function CardsSummary({ compact = false }) {
  const { state, members } = useStore();
  const { month } = useMonth();
  const atual = monthOf(today());
  const cartoes = (state.cards ?? []).filter((c) => !c.deletedAt);
  const compras = state.cardPurchases ?? [];
  if (compact && cartoes.length === 0) return null;
  const totalFaturas = cartoes.reduce(
    (t, c) => t + invoiceFor(c, compras, month, members, {}, state.billOccurrences).total,
    0,
  );
  return (
    <section data-tour="cartoes-resumo" className="box p-5">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="flex items-center gap-2 font-bold">
          <CreditCardIcon size={18} strokeWidth={2} className="text-[var(--navy-2)]" />
          Cartões
        </h2>
        {cartoes.length > 0 && (
          <span className="text-xs text-ink/55">
            Faturas de {monthLabel(month)}: <Money cents={totalFaturas} className="font-semibold text-ink" />
          </span>
        )}
      </div>
      {cartoes.length === 0 ? (
        <p className="text-sm text-ink/60">
          Cadastre seus cartões para ver as faturas e o limite aqui.
        </p>
      ) : (
        <ul className="space-y-4">
          {cartoes.map((c) => {
            const f = invoiceFor(c, compras, month, members, {}, state.billOccurrences);
            const occ = state.billOccurrences.find(
              (o) => o.id === `fatura_${c.id}_${month}` && !o.deletedAt,
            );
            const paga = occ?.status === `paid`;
            const atualPaga =
              state.billOccurrences.find(
                (o) => o.id === `fatura_${c.id}_${atual}` && !o.deletedAt,
              )?.status === `paid`;
            const usado = committedLimit(c, compras, atual, atualPaga, state.billOccurrences);
            const pct = c.limitCents ? Math.min(100, (usado / c.limitCents) * 100) : 0;
            return (
              <li key={c.id}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold truncate">{c.name}</span>
                    {!compact && members.length > 1 && <MemberTag uid={c.owner} />}
                  </span>
                  <Money cents={f.total} className="font-bold shrink-0" />
                </div>
                <p className="text-xs text-ink/55 flex items-center justify-between gap-2 mt-0.5">
                  <span>
                    {f.total > 0
                      ? `Fatura vence ${f.dueDate.slice(8)}/${f.dueDate.slice(5, 7)}`
                      : `Sem fatura em ${monthLabel(month)}`}
                  </span>
                  {f.total > 0 &&
                    (paga ? (
                      <span className="tag tag-ok">✓ Paga</span>
                    ) : f.dueDate < today() ? (
                      <span className="tag tag-danger">! Atrasada</span>
                    ) : (
                      <span className="tag tag-dashed">Em aberto</span>
                    ))}
                </p>
                {c.limitCents ? (
                  <>
                    <div className={`bar mt-2 ${usado > c.limitCents ? `bar-over` : ``}`}>
                      <div style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[11px] text-ink/55 mt-1 flex justify-between">
                      <span>
                        Comprometido <Money cents={usado} />
                      </span>
                      <span>
                        Livre <Money cents={Math.max(0, c.limitCents - usado)} />
                      </span>
                    </p>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <Link
        to="/cartoes"
        className={`mt-3 items-center justify-center gap-1 text-sm font-semibold text-[var(--navy-2)] py-1 ${compact ? `hidden md:flex` : `flex`}`}
      >
        {cartoes.length ? `Ver compras e faturas` : `Cadastrar cartão`} <ChevronRightIcon size={16} />
      </Link>
    </section>
  );
}
