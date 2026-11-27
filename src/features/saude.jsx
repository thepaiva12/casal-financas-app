import { PieChart as PieChartIcon, ShieldCheck as ShieldCheckIcon } from "lucide-react";
import { Link } from "react-router";
import { Money } from "../components/ui";
import { goalBalance } from "../lib/calculos";
import { monthOf, today } from "../lib/datas";
import {
  emergencyReserve,
  findReserveGoal,
  fixedMonthlyCost,
  rule503020,
} from "../lib/saude";
import { useMonth } from "../store/mes";
import { useMonthData, useStore } from "../store/store";
import { groupKey, spentByCategory } from "./limites";

const NIVEL = {
  critico: { texto: `Crítico: menos de 1 mês guardado`, cor: `text-[var(--danger-fg)]` },
  baixo: { texto: `Baixo: o ideal é pelo menos 3 meses`, cor: `text-[var(--danger-fg)]` },
  bom: { texto: `Bom: já passou de 3 meses`, cor: `text-[var(--ok-fg)]` },
  otimo: { texto: `Ótimo: 6 meses ou mais guardados`, cor: `text-[var(--ok-fg)]` },
};

function Cartao({ icon: Icon, title, tour, children }) {
  return (
    <section data-tour={tour} className="box p-5">
      <h2 className="flex items-center gap-2 font-bold mb-3">
        <Icon size={18} strokeWidth={2} className="text-[var(--navy-2)]" />
        {title}
      </h2>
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
    [`essential`, `debt`, `non-essential`, `daily`, `investment`].map((g) => [
      g,
      porCategoria.get(groupKey(g)) ?? 0,
    ]),
  );
  const partes = rule503020(entradas, grupos, v.forecast.couple.goals);
  return (
    <Cartao icon={PieChartIcon} title="Regra 50/30/20" tour="regra">
      {entradas <= 0 ? (
        <p className="text-sm text-ink/60">
          Lance as entradas do mês para ver a divisão.
        </p>
      ) : (
        <>
          <p className="text-xs text-ink/55 -mt-1 mb-4">
            Das entradas do mês: até 50% em necessidades, até 30% em desejos e
            pelo menos 20% para o futuro.
          </p>
          <div className="space-y-4">
            {partes.map((p) => (
              <div key={p.key}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold">{p.label}</span>
                  <span>
                    <b className={p.ok ? `text-[var(--ok-fg)]` : `text-[var(--danger-fg)]`}>
                      {p.pct}%
                    </b>
                    <span className="text-ink/45">
                      {" "}
                      / {p.max ? `até` : `mín.`} {p.ideal}%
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
                <p className="text-[11px] text-ink/50 mt-1 flex justify-between">
                  <span>
                    <Money cents={p.cents} /> de <Money cents={p.idealCents} />{" "}
                    {p.max ? `no máximo` : `no mínimo`}
                  </span>
                  <span>
                    {p.key === `needs`
                      ? `essenciais + dívidas`
                      : p.key === `wants`
                        ? `não essenciais + dia a dia`
                        : `investimento + metas`}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </Cartao>
  );
}
