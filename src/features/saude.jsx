import { PieChart as PieChartIcon, ShieldCheck as ShieldCheckIcon } from "lucide-react";
import { Link } from "react-router";
import { Money } from "../components/ui";
import { Donut } from "../components/Rosca";

// Cor de cada parte da regra (segue o tema)
const COR_PARTE = {
  needs: `var(--navy-2)`,
  wants: `color-mix(in srgb, var(--navy-2) 45%, white)`,
  future: `var(--glow)`,
  giving: `color-mix(in srgb, var(--glow) 50%, var(--navy))`,
};
import { goalBalance } from "../lib/calculos";
import { monthOf, today } from "../lib/datas";
import {
  emergencyReserve,
  findReserveGoal,
  fixedMonthlyCost,
  BUDGET_RULES,
  budgetRule,
} from "../lib/saude";
import { useMonth } from "../store/mes";
import { DEFAULT_PREFS } from "../store/padroes";
import { useMonthData, useStore } from "../store/store";
import { groupKey, spentByCategory } from "./limites";

const NIVEL = {
  critico: { texto: `Crítico: menos de 1 mês guardado`, cor: `text-[var(--danger-fg)]` },
  baixo: { texto: `Baixo: o ideal é pelo menos 3 meses`, cor: `text-[var(--danger-fg)]` },
  bom: { texto: `Bom: já passou de 3 meses`, cor: `text-[var(--ok-fg)]` },
  otimo: { texto: `Ótimo: 6 meses ou mais guardados`, cor: `text-[var(--ok-fg)]` },
};

function Cartao({ icon: Icon, title, tour, action, children }) {
  return (
    <section data-tour={tour} className="box p-5">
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
    <Cartao icon={ShieldCheckIcon} title="Reserva de emergência" tour="reserva">
      {custo <= 0 ? (
        <p className="text-sm text-ink/60">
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
          <p className="text-3xl font-bold tracking-tight">
            {r.months.toLocaleString(`pt-BR`)}{" "}
            <span className="text-base font-semibold text-ink/60">
              {r.months === 1 ? `mês` : `meses`} de custo fixo
            </span>
          </p>
          <p className={`text-xs font-semibold mt-1 ${NIVEL[r.level].cor}`}>
            {NIVEL[r.level].texto}
          </p>
          <div className="relative mt-4">
            <div className="bar">
              <div style={{ width: `${pct}%` }} />
            </div>
            <span
              className="absolute -top-1 h-4 border-l-2 border-dashed border-ink/30"
              style={{ left: `50%` }}
              title="3 meses"
            />
          </div>
          <p className="flex justify-between text-[11px] text-ink/50 mt-1">
            <span>0</span>
            <span>3 meses</span>
            <span>6 meses</span>
          </p>
          <p className="text-sm mt-3 flex justify-between">
            <span className="text-ink/60">Guardado</span>
            <Money cents={saldo} className="font-semibold" />
          </p>
          <p className="text-sm flex justify-between">
            <span className="text-ink/60">Custo fixo/mês</span>
            <Money cents={custo} />
          </p>
          {r.missing > 0 && (
            <p className="text-sm flex justify-between">
              <span className="text-ink/60">Falta para 6 meses</span>
              <Money cents={r.missing} />
            </p>
          )}
          <Link
            to="/metas"
            className="block text-center text-sm font-semibold text-[var(--navy-2)] mt-3"
          >
            Guardar na reserva ›
          </Link>
        </>
      )}
    </Cartao>
  );
}

// Regra 50/30/20 sobre as entradas do mês
export function RuleCard() {
  const { state } = useStore();
  const { month } = useMonth();
  const v = useMonthData(month);
  const entradas = v.forecast.couple.incomes;
  const porCategoria = spentByCategory(
    [
      ...state.billOccurrences.filter((o) => o.month === month),
      ...state.expenses.filter((e) => e.month === month),
    ],
    state.categories,
  );
  const grupos = Object.fromEntries(
    [`essential`, `debt`, `non-essential`, `daily`, `investment`, `giving`].map((g) => [
      g,
      porCategoria.get(groupKey(g)) ?? 0,
    ]),
  );
  const chave = BUDGET_RULES[state.prefs?.budgetRule]
    ? state.prefs.budgetRule
    : DEFAULT_PREFS.budgetRule;
  const regra = BUDGET_RULES[chave];
  // metas não entram (como no caixa): Futuro = só o que foi gasto em investimento
  const partes = budgetRule(entradas, grupos, 0, chave);
  const totalGasto = partes.reduce((t, p) => t + p.cents, 0);
  return (
    <Cartao
      icon={PieChartIcon}
      title={`Gastos do mês · ${regra.nome}`}
      tour="regra"
      action={
        <Link to="/analise" className="btn btn-sm">
          Análise
        </Link>
      }
    >
      {entradas <= 0 ? (
        <p className="text-sm text-ink/60">
          Lance as entradas do mês para ver a divisão.
        </p>
      ) : (
        <>
          <p className="text-xs text-ink/55 -mt-1 mb-4">
            Das entradas do mês: {regra.resumo}.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <Donut
              slices={partes.map((p) => ({ key: p.key, cents: p.cents, color: COR_PARTE[p.key] }))}
              total={totalGasto}
            />
            <div className="space-y-3.5 flex-1 min-w-0 w-full">
              {partes.map((p) => (
                <div key={p.key}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 font-semibold min-w-0">
                      <span className="size-3 rounded-full shrink-0" style={{ background: COR_PARTE[p.key] }} />
                      <span className="truncate">{p.label}</span>
                    </span>
                    <span className="whitespace-nowrap">
                      <Money cents={p.cents} className="text-sm" />{" "}
                      <b className={p.ok ? `text-[var(--ok-fg)]` : `text-[var(--danger-fg)]`}>{p.pct}%</b>
                      <span className="text-ink/45 text-xs">
                        {" "}/ {p.max ? `até` : `mín.`} {p.ideal}%
                      </span>
                    </span>
                  </div>
                  <div className="relative mt-1.5">
                    <div className={`bar ${p.ok ? `` : `bar-over`}`}>
                      <div style={{ width: `${Math.min(100, p.pct)}%` }} />
                    </div>
                    <span
                      className="absolute -top-1 h-4 border-l-2 border-dashed border-ink/40"
                      style={{ left: `${p.ideal}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-ink/50 mt-1 flex justify-between gap-2">
                    <span>
                      {p.max ? `máx. ` : `mín. `}
                      <Money cents={p.idealCents} />
                    </span>
                    <span className="truncate">{p.legenda}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </Cartao>
  );
}
