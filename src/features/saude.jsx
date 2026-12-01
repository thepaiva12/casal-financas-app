import { PieChart as PieChartIcon, ShieldCheck as ShieldCheckIcon } from "lucide-react";
import { Link } from "react-router";
import { Money } from "../components/ui";
import { Donut } from "../components/Rosca";

// Cor de cada grupo de categoria (segue o tema)
const COR_GRUPO = {
  essential: `var(--navy-2)`,
  "non-essential": `color-mix(in srgb, var(--navy-2) 45%, white)`,
  debt: `color-mix(in srgb, var(--navy) 30%, white)`,
  daily: `var(--glow)`,
  investment: `var(--navy)`,
  giving: `color-mix(in srgb, var(--glow) 55%, var(--navy))`,
};
import { goalBalance } from "../lib/calculos";
import { monthOf, today } from "../lib/datas";
import {
  emergencyReserve,
  findReserveGoal,
  fixedMonthlyCost,
} from "../lib/saude";
import { useMonth } from "../store/mes";
import { useMonthData, useStore } from "../store/store";
import { groupKey, spentByCategory } from "./limites";
import { GROUP_LABELS, GROUP_ORDER } from "../lib/categorias";

const NIVEL = {
  critico: { texto: `Crítico: menos de 1 mês guardado`, cor: `text-[var(--danger-fg)]` },
  baixo: { texto: `Baixo: o ideal é pelo menos 3 meses`, cor: `text-[var(--danger-fg)]` },
  bom: { texto: `Bom: já passou de 3 meses`, cor: `text-[var(--ok-fg)]` },
  otimo: { texto: `Ótimo: 6 meses ou mais guardados`, cor: `text-[var(--ok-fg)]` },
};

function Cartao({ icon: Icon, title, tour, action, children }) {
  return (
    <section data-tour={tour} className="box p-4 md:p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="flex items-center gap-2 font-bold">
          <Icon size={18} strokeWidth={2} className="text-[var(--navy-2)]" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// Reserva de emergência: quantos meses do custo fixo o dinheiro guardado cobre
export function ReserveCard() {
  const { state, members, create } = useStore();
  const { month } = useMonth();
  const custo = fixedMonthlyCost(state.billOccurrences, month);
  const meta = findReserveGoal(state.goals);
  const saldo = meta
    ? goalBalance(state.goalMovements.filter((m) => m.goalId === meta.id))
    : 0;
  const r = emergencyReserve(saldo, custo);
  const pct = Math.min(100, r.target > 0 ? (saldo / r.target) * 100 : 0);

  function criar() {
    const mes = monthOf(today());
    create(`goals`, {
      name: `Reserva de emergência`,
      icon: null,
      targetCents: Math.max(100, r.target),
      targetMonth: null,
      startMonth: mes,
      owner: members.length > 1 ? `both` : state.me,
      split: members.length > 1 ? { mode: `equal` } : null,
      monthlyPlanCents: null,
      status: `active`,
      isReserve: true,
    });
  }

  return (
    <Cartao
      icon={ShieldCheckIcon}
      title="Reserva de emergência"
      tour="reserva"
      action={
        meta && custo > 0 ? (
          <span
            className={`tag !text-xs !leading-6 !px-3 ${r.level === `critico` || r.level === `baixo` ? `tag-danger` : `tag-ok`}`}
          >
            {r.months.toLocaleString(`pt-BR`)} {r.months === 1 ? `mês` : `meses`}
          </span>
        ) : null
      }
    >
      {custo <= 0 ? (
        <p className="text-sm text-ink/70">
          Cadastre as contas do mês para calcular quanto guardar.
        </p>
      ) : !meta ? (
        <>
          <p className="text-sm text-ink/70 mb-3">
            O ideal é ter guardado <b>6 meses</b> do custo fixo (
            <Money cents={custo} />
            /mês): <Money cents={r.target} className="font-semibold" />.
          </p>
          <button className="btn btn-ink btn-sm w-full" onClick={criar}>
            Criar reserva
          </button>
        </>
      ) : (
        <>
          <p className="hidden md:block text-3xl font-bold tracking-tight">
            {r.months.toLocaleString(`pt-BR`)}{" "}
            <span className="text-base font-semibold text-ink/70">
              {r.months === 1 ? `mês` : `meses`} de custo fixo
            </span>
          </p>
          <p className={`text-xs font-semibold mt-1 ${NIVEL[r.level].cor}`}>
            {NIVEL[r.level].texto}
          </p>
          <div className="relative mt-3 md:mt-4">
            <div className="bar">
              <div style={{ width: `${pct}%` }} />
            </div>
            <span
              className="absolute -top-1 h-4 border-l-2 border-dashed border-ink/30"
              style={{ left: `50%` }}
              title="3 meses"
            />
          </div>
          <p className="flex justify-between text-xs md:text-[11px] text-ink/65 mt-1">
            <span>0</span>
            <span>3 meses</span>
            <span>6 meses</span>
          </p>
          <p className="text-sm mt-3 flex justify-between">
            <span className="text-ink/70">Guardado</span>
            <Money cents={saldo} className="font-semibold" />
          </p>
          <p className="text-sm flex justify-between">
            <span className="text-ink/70">Custo fixo/mês</span>
            <Money cents={custo} />
          </p>
          {r.missing > 0 && (
            <p className="text-sm flex justify-between">
              <span className="text-ink/70">Falta para 6 meses</span>
              <Money cents={r.missing} />
            </p>
          )}
          <Link
            to="/metas"
            className="block text-center text-sm font-semibold text-[var(--navy-2)] mt-1 py-2.5"
          >
            Guardar na reserva ›
          </Link>
        </>
      )}
    </Cartao>
  );
}

// Gastos do mês por grupo de categoria (contas + gastos)
export function CategoryCard() {
  const { state } = useStore();
  const { month } = useMonth();
  const porCategoria = spentByCategory(
    [
      ...state.billOccurrences.filter((o) => o.month === month),
      ...state.expenses.filter((e) => e.month === month),
    ],
    state.categories,
  );
  const grupos = GROUP_ORDER.map((g) => ({
    key: g,
    label: GROUP_LABELS[g],
    cents: porCategoria.get(groupKey(g)) ?? 0,
    color: COR_GRUPO[g],
  })).filter((g) => g.cents > 0);
  const total = grupos.reduce((t, g) => t + g.cents, 0);
  return (
    <Cartao
      icon={PieChartIcon}
      title="Gastos por categoria"
      tour="categorias"
      action={
        <Link to="/analise" className="btn btn-sm">
          Análise
        </Link>
      }
    >
      {total <= 0 ? (
        <p className="text-sm text-ink/70">Nada lançado em contas ou gastos neste mês.</p>
      ) : (
        <>
        {/* celular: barra dividida por grupo + lista com letra normal */}
        <div className="sm:hidden">
          <p className="flex items-baseline justify-between text-sm">
            <span className="text-ink/70">Total do mês</span>
            <Money cents={total} className="text-lg font-bold" />
          </p>
          <div className="flex h-3 rounded-full overflow-hidden gap-0.5 mt-2 mb-3" aria-hidden="true">
            {grupos.map((g) => (
              <span key={g.key} style={{ width: `${(g.cents / total) * 100}%`, background: g.color }} />
            ))}
          </div>
          <ul className="space-y-2.5">
            {grupos.map((g) => (
              <li key={g.key} className="flex items-center gap-2.5 text-sm">
                <span className="size-3 rounded-full shrink-0" style={{ background: g.color }} />
                <span className="flex-1 min-w-0 truncate">{g.label}</span>
                <Money cents={g.cents} className="font-semibold whitespace-nowrap" />
                <span className="text-xs text-ink/65 w-9 text-right num">
                  {Math.round((g.cents / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden sm:flex items-center gap-6">
          <Donut slices={grupos} total={total} className="size-20 min-[400px]:size-24 sm:size-44"
            stroke={11} />
          <ul className="space-y-2 sm:space-y-3 flex-1 min-w-0 sm:border-l sm:border-line sm:pl-6">
            {grupos.map((g) => (
              <li key={g.key} className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                <span className="size-2.5 sm:size-3 rounded-full shrink-0" style={{ background: g.color }} />
                <span className="flex-1 min-w-0 font-semibold truncate">{g.label}</span>
                <Money cents={g.cents} className="text-xs sm:text-sm whitespace-nowrap" />
                <span className="hidden min-[400px]:inline text-xs md:text-[10px] sm:text-xs text-ink/65 w-7 sm:w-10 text-right num">
                  {Math.round((g.cents / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
        </>
      )}
    </Cartao>
  );
}
