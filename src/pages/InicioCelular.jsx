import {
  ChevronRight as ChevronRightIcon,
  Monitor as MonitorIcon,
  Plus as PlusIcon,
} from "lucide-react";
import { Link } from "react-router";
import { Assinatura, MemberTag, Money } from "../components/ui";
import { CardsSummary } from "../features/cartoesResumo";
import { openNewExpense } from "../lib/celular";
import { today } from "../lib/datas";
import { useMonth } from "../store/mes";
import { useMonthData, useStore } from "../store/store";

// Tela inicial do celular: só o essencial (caixa, lançar gasto, contas e entradas)
export function MobileHome() {
  const { month } = useMonth();
  const { members } = useStore();
  const v = useMonthData(month);
  const c = v.forecast.couple;
  const hoje = today();
  const pendentes = v.data.bills
    .filter((b) => !b.deletedAt && b.status !== `paid`)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const linhas = [
    { label: `Entradas`, cents: c.incomes, sinal: `+` },
    { label: `Contas`, cents: c.bills, sinal: `−` },
    { label: `Gastos`, cents: c.expenses, sinal: `−` },
    ...(c.goals > 0 ? [{ label: `Metas`, cents: c.goals, sinal: `−` }] : []),
  ];
  return (
    <div className="space-y-4">
      <section
        data-tour="mobile-caixa"
        className="rounded-[var(--radius)] p-5 text-white shadow-[var(--shadow)]"
        style={{ background: `var(--fill)` }}
      >
        <p className="text-sm text-white/70">Caixa do mês</p>
        <Money
          cents={c.cash}
          className="block text-4xl font-bold tracking-tight mt-1"
        />
        <div className="mt-4 pt-3 border-t border-white/15 space-y-1.5 text-sm">
          {linhas.map((l) => (
            <p key={l.label} className="flex justify-between text-white/80">
              <span>{l.label}</span>
              <span>
                {l.sinal} <Money cents={l.cents} />
              </span>
            </p>
          ))}
        </div>
      </section>

      <button
        data-tour="mobile-gasto"
        className="btn btn-ink w-full !py-4 !text-base"
        onClick={openNewExpense}
      >
        <PlusIcon size={20} strokeWidth={2.75} /> Lançar gasto
      </button>

      <section data-tour="mobile-contas" className="box p-4">
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="font-bold">Contas a pagar</h2>
          <span className="text-xs text-ink/55">
            {pendentes.length} · <Money cents={pendentes.reduce((t, b) => t + b.amountCents, 0)} />
          </span>
        </div>
        {pendentes.length === 0 ? (
          <p className="text-sm text-ink/60 py-2">Tudo pago neste mês.</p>
        ) : (
          <ul className="divide-y divide-line">
            {pendentes.slice(0, 5).map((b) => {
              const atrasada = b.dueDate < hoje;
              return (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block font-semibold truncate">{b.name}</span>
                    <span
                      className={`text-xs ${atrasada ? `text-[var(--danger-fg)] font-semibold` : `text-ink/55`}`}
                    >
                      {atrasada ? `Atrasada · ` : `Vence `}
                      {b.dueDate.slice(8)}/{b.dueDate.slice(5, 7)}
                    </span>
                  </span>
                  <Money cents={b.amountCents} className="font-semibold shrink-0" />
                </li>
              );
            })}
          </ul>
        )}
        <Link
          to="/contas"
          className="mt-2 flex items-center justify-center gap-1 text-sm font-semibold text-[var(--navy-2)] py-2"
        >
          Ver e pagar contas <ChevronRightIcon size={16} />
        </Link>
      </section>

      <CardsSummary compact />

      <section data-tour="mobile-entradas" className="box p-4">
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="font-bold">Entradas do mês</h2>
          <Money cents={c.incomes} className="font-bold" />
        </div>
        <div className="space-y-1.5">
          {members.map((uid) => (
            <p key={uid} className="flex items-center justify-between text-sm">
              <MemberTag uid={uid} />
              <Money cents={v.incomes[uid] ?? 0} />
            </p>
          ))}
        </div>
        <Link
          to="/entradas"
          className="mt-2 flex items-center justify-center gap-1 text-sm font-semibold text-[var(--navy-2)] py-2"
        >
          Lançar entradas <ChevronRightIcon size={16} />
        </Link>
      </section>

      <DesktopNotice />
      <Assinatura className="text-center pt-2" />
    </div>
  );
}

export function DesktopNotice({ className = `` }) {
  return (
    <p
      data-tour="mobile-aviso"
      className={`box p-3 text-xs text-ink/70 flex items-start gap-2 ${className}`}
    >
      <MonitorIcon size={16} className="shrink-0 mt-0.5" />
      <span>
        No celular ficam só o caixa, os gastos, as entradas e as contas. Para a
        administração completa (metas, análise, categorias e configurações),
        use o computador ou o tablet.
      </span>
    </p>
  );
}
