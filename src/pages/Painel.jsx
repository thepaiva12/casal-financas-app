import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowDownLeft as ArrowDownLeftIcon,
  ArrowUpRight as ArrowUpRightIcon,
  BellRing as BellRingIcon,
  CalendarDays as CalendarDaysIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  PieChart as PieChartIcon,
  Plus as PlusIcon,
  ChevronRight as ChevronRightIcon,
  PiggyBank as PiggyBankIcon,
  Receipt as ReceiptIcon,
  Target as TargetIcon,
} from "lucide-react";
import {
  ChangeBadge,
  MemberTag,
  Money,
  PageHeader,
  ProgressBar,
  SummaryCard,
} from "../components/ui";
import { LimitsSummary, groupKey, spentByCategory } from "../features/limites";
import { CategoryCard, ReserveCard } from "../features/saude";
import { findReserveGoal } from "../lib/saude";
import { CardsSummary } from "../features/cartoesResumo";
import { GROUP_LABELS, GROUP_ORDER } from "../lib/categorias";
import { formatMoney } from "../lib/dinheiro";
import {
  goalBalance,
  monthTotalsByMember,
  weeklyBudget,
  weeklyPlan,
} from "../lib/calculos";
import {
  addMonths,
  monthLabel,
  monthOf,
  today,
} from "../lib/datas";
import { useMonth } from "../store/mes";
import { openNewExpense } from "../lib/celular";
import { useMonthData, useStore } from "../store/store";
function StatCard({ icon: Icon, label, cents, highlight }) {
  return (
    <div
      className={`box-strong p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 min-w-0 ${highlight ? `!bg-[var(--navy)] text-white` : ``}`}
    >
      <span
        className={`size-9 sm:size-11 shrink-0 rounded-xl sm:rounded-2xl grid place-items-center ${highlight ? `bg-white/15` : `bg-[var(--sky)] text-[var(--navy-2)]`}`}
      >
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span
          className={`block text-xs font-semibold ${highlight ? `text-white/70` : `text-ink/70`}`}
        >
          {label}
        </span>
        <Money cents={cents} className="text-[15px] sm:text-lg md:text-xl" />
      </span>
    </div>
  );
}
function Panel({ title, icon: Icon, action, children, className = ``, tour }) {
  return (
    <section className={`box-strong p-4 md:p-5 ${className}`} data-tour={tour}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-2 md:mb-4">
          <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
            {Icon && (
              <Icon
                size={18}
                strokeWidth={2}
                className="text-[var(--navy-2)]"
              />
            )}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
function MonthBars({ month, numbers }) {
  const rows = Array.from(
    {
      length: 6,
    },
    (_, item) => addMonths(month, item - 5),
  ).map((item) => {
    const value = numbers(item).forecast.couple;
    return {
      m: item,
      out: value.bills + value.expenses,
    };
  });
  const max = Math.max(1, ...rows.map((item) => item.out));
  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3 h-36" aria-hidden="true">
        {rows.map((item) => (
          <div key={item.m} className="flex-1 h-full flex items-end">
            <div
              className="w-full rounded-t-xl rounded-b-md transition-[height]"
              title={`${monthLabel(item.m)}`}
              style={{
                height: `${Math.max(4, (item.out / max) * 100)}%`,
                background:
                  item.m === month
                    ? `linear-gradient(180deg, var(--navy-2), var(--navy))`
                    : `color-mix(in srgb, var(--navy) 12%, transparent)`,
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2 sm:gap-3 mt-2">
        {rows.map((item) => (
          <span
            key={item.m}
            className={`flex-1 text-center text-xs md:text-[11px] font-semibold capitalize ${item.m === month ? `text-ink` : `text-ink/65`}`}
          >
            {monthLabel(item.m).slice(0, 3)}
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {rows.map((item) => (
          <li key={item.m}>
            {monthLabel(item.m)}: {item.out / 100} reais
          </li>
        ))}
      </ul>
    </div>
  );
}
function WeeklyPlanView({ plan, available, semEntradas }) {
  const atual = available > 0 ? plan.current : null;
  // no celular aparece só uma semana: a atual (ou a primeira, em outro mês)
  const naTelaPequena = plan.weeks.find((w) => w.current) ?? plan.weeks[0];
  return (
    <>
      <p className="text-xs text-ink/70 -mt-2 mb-3">
        <Money cents={available} /> ÷ {plan.weeks.length} semanas
      </p>
      {available > 0 ? (
        <p className="text-sm">
          Sugestão por semana:{" "}
          <Money cents={plan.perWeek} className="font-bold text-lg" />
        </p>
      ) : semEntradas ? (
        <p className="text-sm text-ink/70">
          Lance as entradas do mês para ver quanto dá para gastar por semana.
        </p>
      ) : (
        <p className="text-sm font-semibold text-[var(--danger-fg)]">
          Não sobra nada para gastos neste mês: as contas e metas já usam
          todas as entradas.
        </p>
      )}
      {atual && (
        <div className="mt-3">
          <ProgressBar
            value={atual.spent}
            max={plan.perWeek}
            label="Gasto nesta semana"
          />
          <p
            className={`text-sm font-semibold mt-2 ${atual.over ? `text-[var(--danger-fg)]` : ``}`}
          >
            {atual.over ? (
              <>
                Passaram <Money cents={atual.spent - plan.perWeek} /> nesta
                semana
              </>
            ) : (
              <>
                Ainda dá para gastar{" "}
                <Money cents={plan.perWeek - atual.spent} /> nesta semana
              </>
            )}
          </p>
        </div>
      )}
      <ul className="mt-3 space-y-1.5 text-sm">
        {plan.weeks.map((w) => (
          <li
            key={w.index}
            className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 ${w.current ? `bg-[var(--navy)]/8 font-semibold` : ``} ${w.index === naTelaPequena?.index ? `` : `max-md:hidden`}`}
          >
            <span className="text-xs text-ink/70">
              Semana {w.index}
              <span className="md:hidden text-ink/65"> de {plan.weeks.length}</span>{" "}
              <span className="text-ink/65">
                · dias {w.firstDay}–{w.lastDay}
              </span>
            </span>
            <span
              className={`text-xs ${w.over ? `text-[var(--danger-fg)] font-semibold` : ``}`}
            >
              <Money cents={w.spent} />
              <span className="text-ink/65"> / </span>
              <Money cents={plan.perWeek} className="text-ink/65" />
            </span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between items-baseline mt-3 pt-3 border-t border-line text-sm">
        <span>Gasto no mês</span>
        <span>
          <Money cents={plan.spentMonth} />
          <span className="text-ink/65"> / </span>
          <Money cents={available} className="text-ink/70" />
        </span>
      </div>
    </>
  );
}
const HIDE_KEY = `casal-financas-esconder-valores`;
function useHiddenValues() {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDE_KEY) === `1`;
    } catch {
      return false;
    }
  });
  const toggle = () =>
    setHidden((h) => {
      try {
        localStorage.setItem(HIDE_KEY, h ? `0` : `1`);
      } catch {}
      return !h;
    });
  return [hidden, toggle];
}

// Número do mês com variação em relação ao mês anterior
function MiniStat({ icon: Icon, label, cents, prev, goodWhenUp = false, hidden }) {
  return (
    <div className="box-strong p-2.5 sm:p-4 min-w-0">
      <span className="flex sm:block items-center gap-1.5 mb-1 sm:mb-0">
        <span className="size-6 sm:size-9 shrink-0 rounded-lg sm:rounded-xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)] sm:mb-2">
          <Icon size={14} strokeWidth={2.2} className="sm:size-[17px]" />
        </span>
        <span className="block text-xs md:text-[11px] sm:text-xs font-semibold text-ink/70">{label}</span>
      </span>
      <span className="block num font-bold text-[13px] min-[400px]:text-sm sm:text-lg whitespace-nowrap tracking-tight">
        {hidden ? `R$ ••••` : formatMoney(cents)}
      </span>
      {!hidden && (
        <span className="block mt-0.5 sm:mt-1">
          <ChangeBadge prev={prev} cur={cents} goodWhenUp={goodWhenUp} />
        </span>
      )}
    </div>
  );
}

// Aviso de contas atrasadas / vencendo hoje (só do mês atual). Clique abre Contas filtrada.
function BillsAlert() {
  const { state } = useStore(),
    { setMonth } = useMonth(),
    navigate = useNavigate(),
    hoje = today(),
    mes = monthOf(hoje),
    abertas = state.billOccurrences.filter(
      (o) => o.month === mes && !o.deletedAt && !o.viaCard && o.status === `pending`,
    ),
    atrasadas = abertas.filter((o) => o.dueDate < hoje),
    deHoje = abertas.filter((o) => o.dueDate === hoje),
    soma = (l) => l.reduce((t, o) => t + o.amountCents, 0),
    plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  if (!atrasadas.length && !deHoje.length) return null;
  const abrir = () => {
    setMonth(mes);
    navigate(`/contas?filtro=${atrasadas.length ? `late` : `due`}`);
  };
  return (
    <button
      type="button"
      onClick={abrir}
      className="danger w-full rounded-[var(--radius)] p-4 flex items-center gap-3 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <span className="size-11 shrink-0 rounded-2xl grid place-items-center bg-white/60">
        <BellRingIcon size={22} strokeWidth={2} />
      </span>
      <span className="flex-1 min-w-0">
        {deHoje.length > 0 && (
          <span className="block font-bold">
            {plural(deHoje.length, `conta vencendo hoje`, `contas vencendo hoje`)} ·{" "}
            <Money cents={soma(deHoje)} />
          </span>
        )}
        {atrasadas.length > 0 && (
          <span className={`block ${deHoje.length ? `text-sm font-semibold` : `font-bold`}`}>
            {plural(atrasadas.length, `conta atrasada`, `contas atrasadas`)} ·{" "}
            <Money cents={soma(atrasadas)} />
          </span>
        )}
        <span className="block text-xs opacity-80">Toque para ver e pagar</span>
      </span>
      <ChevronRightIcon size={20} />
    </button>
  );
}

export function DashboardPage() {
  const [hidden, toggleHidden] = useHiddenValues();
  let { month } = useMonth(),
    { state, members } = useStore(),
    value = useMonthData(month),
    numbers = useMonthNumbers(),
    value2 = today(),
    value3 = monthOf(value2) === month,
    // orçamento sempre dividido pelas semanas do mês
    value4 = true,
    items = value.data.expenses.filter(
      (item) => !item.deletedAt && !item.fundedByGoal,
    ),
    result = useMemo(() => {
      let value9 = value.available.couple,
        value10 =
          value4 && value3 ? weeklyBudget(value9, month, value2, items) : null,
        value11 = (item) =>
          !value10 ||
          value4 ||
          (Number(item.slice(8)) >= value10.firstDay &&
            Number(item.slice(8)) <= value10.lastDay);
      return {
        canSpend: value10 ? value10.canSpend : value9,
        spent: value10
          ? value10.spent
          : items.reduce((item, amount) => item + amount.amountCents, 0),
        week: value10,
        byPerson: members.map((item) => ({
          uid: item,
          spent: items
            .filter(
              (expense) => expense.spentBy === item && value11(expense.day),
            )
            .reduce((item2, amount) => item2 + amount.amountCents, 0),
        })),
      };
    }, [value, members, items, value4, value3, month, value2]),
    plan = value4
      ? weeklyPlan(value.available.couple, month, items, value2)
      : null,
    value6 = result.week,
    value7 = result.spent > result.canSpend,
    value8 = value4 && value3 ? `nesta semana` : `no mês`,
    goals = state.goals
      .filter((item) => !item.deletedAt && item.status === `active`)
      .map((item) => ({
        g: item,
        bal: goalBalance(
          state.goalMovements.filter((movement) => movement.goalId === item.id),
        ),
      }))
      .sort(
        (item, item2) =>
          item2.bal / item2.g.targetCents - item.bal / item.g.targetCents,
      );
  const cur = value.forecast.couple,
    prev = numbers(addMonths(month, -1)).forecast.couple,
    spentTotal = cur.bills + cur.expenses,
    prevSpent = prev.bills + prev.expenses;
  const reserva = findReserveGoal(state.goals),
    topGoals = goals
      .filter((x) => x.g.id !== reserva?.id)
      .sort(
        (a, b) =>
          b.bal / b.g.targetCents - a.bal / a.g.targetCents ||
          a.g.targetCents - b.g.targetCents,
      )
      .slice(0, 3);
  const pending = numbers(month).pending;
  const prevCash = prev.cash,
    abertas = pending.length;
  return (
    <div className="space-y-3 md:space-y-5">
      <BillsAlert />
    <div className="grid gap-3 md:gap-5 xl:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_340px] items-start">
      {/* Coluna 1: saldo, orçamento e lançamentos */}
      <div className="contents xl:block xl:space-y-5 min-w-0">
        <section
          data-tour="kpis"
          className="order-1 xl:order-none relative overflow-hidden box-strong p-4 md:p-5 max-md:!bg-[var(--navy)] max-md:!border-transparent max-md:text-white"
        >
          {/* brilho decorativo do cartão escuro (só no celular) */}
          <span
            aria-hidden="true"
            className="md:hidden absolute -right-16 -top-10 size-64 rounded-full opacity-40 blur-2xl"
            style={{ background: `radial-gradient(circle, var(--navy-2), transparent 70%)` }}
          />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink/70 max-md:text-white/80">
              {cur.cash < 0 ? `Faltando no mês` : `Saldo disponível`}
            </span>
            <button
              type="button"
              className="btn !p-2.5 md:!p-1.5 max-md:!bg-white/10 max-md:!border-white/15 max-md:!text-white"
              onClick={toggleHidden}
              aria-label={hidden ? `Mostrar valores` : `Esconder valores`}
              title={hidden ? `Mostrar valores` : `Esconder valores`}
            >
              {hidden ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          </div>
          <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 mt-1 mb-3 md:mt-2 md:mb-5">
          <p
            className={`num text-[32px] leading-tight md:text-4xl xl:text-5xl font-extrabold tracking-tight md:w-full ${cur.cash < 0 ? `text-[var(--danger-fg)] max-md:text-[#ffb4bd]` : ``}`}
          >
            {hidden ? `R$ ••••` : formatMoney(cur.cash)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink/70 max-md:text-white/75">
            {!hidden && (
              <span className="rounded-full font-bold max-md:bg-white max-md:text-[var(--ok-fg)] max-md:px-2 max-md:py-0.5">
                <ChangeBadge prev={prevCash} cur={cur.cash} goodWhenUp />
              </span>
            )}
            <span className="max-md:hidden">em relação a {monthLabel(addMonths(month, -1))}</span>
            <span className="md:hidden">vs {monthLabel(addMonths(month, -1)).slice(0, 3)}</span>
            <span className="w-full max-md:hidden">
              {`Entradas − contas − gastos · `}
              {abertas ? `${abertas} ${abertas === 1 ? `conta` : `contas`} em aberto` : `contas em dia`}
            </span>
          </div>
          </div>
          <div className="relative grid grid-cols-2 gap-2">
            <button
              type="button"
              className="btn btn-ink flex items-center justify-center gap-1.5 whitespace-nowrap max-md:!py-3 max-md:![background:#fff] max-md:!text-[var(--navy)] max-md:!shadow-none"
              onClick={openNewExpense}
            >
              <PlusIcon size={16} strokeWidth={2.5} />
              Lançar gasto
            </button>
            <Link
              to="/contas"
              className="btn flex items-center justify-center gap-1.5 whitespace-nowrap max-md:!py-3 max-md:!bg-white/10 max-md:!border-white/25 max-md:!text-white max-md:!shadow-none"
            >
              <ReceiptIcon size={16} />
              Ver contas
            </Link>
          </div>
        </section>

        <Panel
          tour="orcamento"
          title={plan ? `Orçamento semanal` : `Orçamento do mês`}
          icon={CalendarDaysIcon}
          className={`order-6 xl:order-none ${
            (plan ? plan.current?.over : value7)
              ? `ring-2 ring-[var(--danger-fg)]/40`
              : ``
          }`}
        >
          {plan ? (
            <WeeklyPlanView
              plan={plan}
              available={value.available.couple}
              semEntradas={value.forecast.couple.incomes === 0}
            />
          ) : (
            <>
          <p className="text-xs text-ink/70 -mt-2 mb-3">
                {value4 && value6
                  ? `Semana ${value6.index} de ${value6.weeks} · dias ${value6.firstDay}–${value6.lastDay}`
                  : `Mês inteiro`}
              </p>
              <ProgressBar
                value={result.spent}
                max={result.canSpend}
                label={`Gasto ${value8}`}
              />
              <div className="flex justify-between items-baseline mt-2 text-sm">
                <span>
                  <Money cents={result.spent} />{" "}
                  <span className="text-xs text-ink/70">usados</span>
                </span>
                <Money cents={result.canSpend} className="text-ink/70" />
              </div>
              <p
                className={`text-sm font-semibold mt-3 ${value7 ? `text-[var(--danger-fg)]` : ``}`}
              >
                {value7 ? (
                  <>
                    {`Passaram `}
                    <Money cents={result.spent - result.canSpend} /> {value8}
                  </>
                ) : (
                  <>
                    {members.length > 1 ? `Podem` : `Pode`}
                    {` gastar `}
                    <Money cents={result.canSpend - result.spent} /> {value8}
                  </>
                )}
              </p>
            </>
          )}
          {members.length > 1 && (
            <div className="mt-4 pt-3 border-t border-line space-y-2">
              {result.byPerson.map((member) => (
                <div
                  key={member.uid}
                  className="flex items-center justify-between text-sm"
                >
                  <MemberTag uid={member.uid} />
                  <Money cents={member.spent} className="text-xs" />
                </div>
              ))}
            </div>
          )}
        </Panel>


        <div className="order-8 xl:order-none min-w-0">
          <LimitsSummary month={month} />
        </div>
      </div>

      {/* Coluna 2: números do mês, categorias e metas */}
      <div className="contents xl:block xl:space-y-5 min-w-0">
        <section data-tour="numeros" className="order-2 xl:order-none">
          {/* celular: uma linha por número, letra grande */}
          <div className="sm:hidden box-strong px-4 py-1 divide-y divide-line">
            {[
              { icon: ArrowDownLeftIcon, label: `Entradas`, cents: cur.incomes, prev: prev.incomes, up: true, to: `/entradas` },
              { icon: ReceiptIcon, label: `Contas`, cents: cur.bills, prev: prev.bills, up: false, to: `/contas` },
              { icon: ArrowUpRightIcon, label: `Gastos`, cents: cur.expenses, prev: prev.expenses, up: false, to: `/gastos` },
            ].map((n) => (
              <Link key={n.label} to={n.to} className="flex items-center gap-3 py-3 active:opacity-70">
                <span className="size-9 shrink-0 rounded-xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)]">
                  <n.icon size={18} strokeWidth={2} />
                </span>
                <span className="flex-1 text-[15px] font-semibold">{n.label}</span>
                <span className="text-right">
                  <span className="block num text-base font-bold">
                    {hidden ? `R$ ••••` : formatMoney(n.cents)}
                  </span>
                  {!hidden && (
                    <span className="block text-xs">
                      <ChangeBadge prev={n.prev} cur={n.cents} goodWhenUp={n.up} />
                    </span>
                  )}
                </span>
                <ChevronRightIcon size={16} className="text-ink/65 shrink-0" />
              </Link>
            ))}
          </div>
          <div className="hidden sm:grid grid-cols-3 gap-3">
            <MiniStat icon={ArrowDownLeftIcon} label="Entradas" cents={cur.incomes} prev={prev.incomes} goodWhenUp hidden={hidden} />
            <MiniStat icon={ReceiptIcon} label="Contas" cents={cur.bills} prev={prev.bills} hidden={hidden} />
            <MiniStat icon={ArrowUpRightIcon} label="Gastos" cents={cur.expenses} prev={prev.expenses} hidden={hidden} />
          </div>
        </section>


        <div className="order-3 xl:order-none min-w-0">
          <CategoryCard />
        </div>

        <Panel
          className="order-4 xl:order-none max-md:hidden"
          tour="meta"
          title="Metas"
          icon={TargetIcon}
          action={
            <Link
              to="/metas"
              className="text-xs font-semibold flex items-center gap-1 text-ink/70 hover:text-ink py-2 -my-2 px-1"
            >
              Ver todas <ChevronRightIcon size={14} />
            </Link>
          }
        >
          {topGoals.length ? (
            <ul className="space-y-3.5 md:space-y-4">
              {topGoals.map(({ g, bal }, idx) => {
                const pct = Math.min(100, Math.round((Math.max(bal, 0) / g.targetCents) * 100));
                return (
                  <li
                    key={g.id}
                    className=""
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 md:mb-1.5">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold truncate">{g.name}</span>
                        <MemberTag uid={g.owner} />
                      </span>
                      <span className="num text-sm font-bold">{pct}%</span>
                    </div>
                    <ProgressBar value={bal} max={g.targetCents} label={g.name} />
                    <p className="text-xs text-ink/70 mt-1">
                      <Money cents={bal} className="text-ink" /> de <Money cents={g.targetCents} />
                      {g.targetMonth ? ` · até ${monthLabel(g.targetMonth)}` : ``}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-ink/70">Nenhuma meta ativa.</p>
          )}
        </Panel>

      </div>

      {/* Coluna 3: reserva e cartões */}
      <div className="contents xl:grid min-w-0 xl:col-span-2 2xl:col-span-1 gap-5 xl:grid-cols-2 2xl:grid-cols-1 content-start items-start">
        <div className="order-5 xl:order-none min-w-0 max-md:hidden">
          <ReserveCard />
        </div>

        <div className="order-7 xl:order-none min-w-0">
          <CardsSummary />
        </div>
      </div>
    </div>
    </div>
  );
}
export function useMonthNumbers() {
  let { state, monthData } = useStore();
  return useMemo(
    () => (item) => {
      let value = monthData(item);
      return {
        forecast: monthTotalsByMember(value, `forecast`),
        actual: monthTotalsByMember(value, `actual`),
        byTarget: spentByCategory(
          [
            ...state.billOccurrences.filter((month) => month.month === item),
            ...state.expenses.filter((month) => month.month === item),
          ],
          state.categories,
        ),
        pending: state.billOccurrences.filter(
          (month) =>
            month.month === item &&
            !month.deletedAt &&
            !month.viaCard &&
            month.status === `pending`,
        ),
      };
    },
    [state, monthData],
  );
}
export function MonthSummary({ month, part }) {
  let { state } = useStore(),
    value = useMonthNumbers(),
    value2 = value(month),
    value3 = addMonths(month, -1),
    value4 = value(value3),
    value5 = month < monthOf(today()),
    items = state.goals.filter(
      (item) =>
        !item.deletedAt &&
        goalBalance(
          state.goalMovements.filter(
            (movement) =>
              movement.goalId === item.id && movement.month <= month,
          ),
        ) >= item.targetCents,
    ),
    value6 = value2.pending.reduce(
      (item, amount) => item + amount.amountCents,
      0,
    ),
    value7 = value2.forecast.couple,
    value8 = value4.forecast.couple,
    items2 = [
      {
        label: `Entradas`,
        prev: value8.incomes,
        cur: value7.incomes,
        goodWhenUp: true,
      },
      {
        label: `Contas`,
        prev: value8.bills,
        cur: value7.bills,
        goodWhenUp: false,
      },
      {
        label: `Gastos`,
        prev: value8.expenses,
        cur: value7.expenses,
        goodWhenUp: false,
      },
      {
        label: `Sobra`,
        prev: value8.cash,
        cur: value7.cash,
        goodWhenUp: true,
      },
    ];
  return part === `evolution` ? (
    <section className="box-strong p-4 mb-6">
      <p className="label mb-1">
        {`Comparado com `}
        {monthLabel(value3)}
      </p>
      <div className="mb-4">
        {items2.map((item) => (
          <div
            key={item.label}
            className="flex justify-between items-center gap-2 text-sm py-1 border-b border-line last:border-b-0"
          >
            <span>{item.label}</span>
            <span className="flex items-center gap-2">
              <Money cents={item.cur} />
              <ChangeBadge
                prev={item.prev}
                cur={item.cur}
                goodWhenUp={item.goodWhenUp}
              />
            </span>
          </div>
        ))}
      </div>
      <SixMonthChart month={month} numbers={value} />
    </section>
  ) : (
    <section className="box-strong p-4 mb-6">
      <p className="label mb-3">
        {value5
          ? `Fechamento de ${monthLabel(month)}`
          : `Resumo de ${monthLabel(month)} até agora`}
      </p>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div
          className={value2.forecast.couple.cash < 0 ? `danger p-2` : `box p-2`}
        >
          <p className="label">Sobra do mês</p>
          <Money cents={value2.forecast.couple.cash} className="text-lg" />
        </div>
        <div className="box p-2">
          <p className="label">Guardado em metas</p>
          <Money cents={value2.actual.couple.goals} className="text-lg" />
        </div>
        <div
          className={`box p-2 ${value5 && value2.pending.length ? `danger` : ``}`}
        >
          <p className="label">Contas em aberto</p>
          <p>
            <span className="num">{value2.pending.length}</span>
            {` · `}
            <Money cents={value6} />
          </p>
        </div>
        <div className="box p-2">
          <p className="label">Metas atingidas</p>
          <p className="text-xs">
            {items.length
              ? items.map((item) => item.name).join(`, `)
              : `Nenhuma ainda`}
          </p>
        </div>
      </div>
    </section>
  );
}
export function SixMonthChart({ month, numbers }) {
  let items = Array.from(
      {
        length: 6,
      },
      (item, item2) => addMonths(month, item2 - 5),
    ).map((item) => {
      let value2 = numbers(item).forecast.couple;
      return {
        m: item,
        inc: value2.incomes,
        out: value2.bills + value2.expenses,
        left: value2.cash,
      };
    }),
    value = Math.max(1, ...items.map((item) => Math.max(item.inc, item.out)));
  return (
    <div>
      <p className="label mb-2">Últimos 6 meses</p>
      <div className="grid grid-cols-6 gap-1 items-end h-28" aria-hidden="true">
        {items.map((item) => (
          <div key={item.m} className="flex items-end gap-[2px] h-full min-w-0">
            <div
              className="flex-1 min-w-0 border border-line border-b-0"
              style={{
                height: `${(item.inc / value) * 100}%`,
              }}
            />

            <div
              className="flex-1 min-w-0 fill-b border-b-0"
              style={{
                height: `${(item.out / value) * 100}%`,
                background: `var(--fill)`,
              }}
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1 border-t border-line pt-1">
        {items.map((item) => (
          <div key={item.m} className="text-center min-w-0">
            <p className="text-xs md:text-[10px] font-bold">
              {monthLabel(item.m).slice(0, 3)}
            </p>
            <p
              className={`num text-xs md:text-[10px] font-normal truncate ${item.left < 0 ? `danger` : ``}`}
            >
              {item.inc || item.out
                ? Math.round(item.left / 100).toLocaleString(`pt-BR`)
                : `—`}
            </p>
          </div>
        ))}
      </div>
      <p className="text-xs mt-2">
        <span className="inline-block w-3 h-3 border border-line align-middle" />
        {` entradas · `}
        <span
          className="inline-block w-3 h-3 border border-line align-middle"
          style={{
            background: `var(--fill)`,
          }}
        />

        {` saídas · número = sobra (R$)`}
      </p>
      <ul className="sr-only">
        {items.map((item) => (
          <li key={item.m}>
            {monthLabel(item.m)}
            {`: entradas `}
            {item.inc / 100}
            {`, saídas `}
            {item.out / 100}
            {`, sobra `}
            {item.left / 100}
            {` reais`}
          </li>
        ))}
      </ul>
    </div>
  );
}
