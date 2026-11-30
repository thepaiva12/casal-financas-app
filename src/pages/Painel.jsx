import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowDownLeft as ArrowDownLeftIcon,
  ArrowUpRight as ArrowUpRightIcon,
  BarChart3 as BarChart3Icon,
  CalendarDays as CalendarDaysIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  PieChart as PieChartIcon,
  Plus as PlusIcon,
  ChevronRight as ChevronRightIcon,
  List as ListIcon,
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
  SegmentedControl,
  SummaryCard,
} from "../components/ui";
import { LimitsSummary, groupKey, spentByCategory } from "../features/limites";
import { ReserveCard, RuleCard } from "../features/saude";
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
  weeksOfMonth,
} from "../lib/datas";
import { useMonth } from "../store/mes";
import { openNewExpense } from "../lib/celular";
import { useMonthData, useStore } from "../store/store";
const GROUP_COLORS = {
  essential: `var(--navy-2)`,
  daily: `var(--glow)`,
  "non-essential": `color-mix(in srgb, var(--navy-2) 45%, white)`,
  investment: `var(--navy)`,
  giving: `color-mix(in srgb, var(--glow) 55%, var(--navy))`,
  debt: `color-mix(in srgb, var(--navy) 30%, white)`,
};
const shortDate = (iso) =>
  iso
    ? `${Number(iso.slice(8, 10))} ${monthLabel(iso.slice(0, 7)).slice(0, 3).toLowerCase()}`
    : ``;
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
          className={`block text-xs font-semibold ${highlight ? `text-white/70` : `text-ink/55`}`}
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
    <section className={`box-strong p-5 ${className}`} data-tour={tour}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-4">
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
              className="w-full rounded-t-xl rounded-b-md transition-all"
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
            className={`flex-1 text-center text-[11px] font-semibold capitalize ${item.m === month ? `text-ink` : `text-ink/45`}`}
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
function Donut({ slices, total }) {
  const R = 52,
    C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="relative size-44 shrink-0">
      <svg viewBox="0 0 140 140" className="size-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={R}
          fill="none"
          strokeWidth="16"
          stroke="color-mix(in srgb, var(--navy) 8%, transparent)"
        />

        {total > 0 &&
          slices.map((item) => {
            const len = (item.cents / total) * C;
            const el = (
              <circle
                key={item.key}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                strokeWidth="16"
                stroke={item.color}
                strokeDasharray={`${Math.max(0, len - 2)} ${C}`}
                strokeDashoffset={-acc}
                strokeLinecap="round"
              />
            );
            acc += len;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <Money cents={total} className="text-base" />
        <span className="text-[11px] text-ink/55 font-semibold">Total</span>
      </div>
    </div>
  );
}
function WeeklyPlanView({ plan, available, semEntradas }) {
  const atual = available > 0 ? plan.current : null;
  return (
    <>
      <p className="text-xs text-ink/55 -mt-2 mb-3">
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
            className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 ${w.current ? `bg-[var(--navy)]/8 font-semibold` : ``}`}
          >
            <span className="text-xs text-ink/70">
              Semana {w.index}{" "}
              <span className="text-ink/45">
                · dias {w.firstDay}–{w.lastDay}
              </span>
            </span>
            <span
              className={`text-xs ${w.over ? `text-[var(--danger-fg)] font-semibold` : ``}`}
            >
              <Money cents={w.spent} />
              <span className="text-ink/45"> / </span>
              <Money cents={plan.perWeek} className="text-ink/45" />
            </span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between items-baseline mt-3 pt-3 border-t border-line text-sm">
        <span>Gasto no mês</span>
        <span>
          <Money cents={plan.spentMonth} />
          <span className="text-ink/45"> / </span>
          <Money cents={available} className="text-ink/60" />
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
    <div className="box-strong p-3 sm:p-4 min-w-0">
      <span className="size-9 rounded-xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)] mb-2">
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className="block text-xs font-semibold text-ink/55">{label}</span>
      <span className="block num font-bold text-[15px] sm:text-lg truncate">
        {hidden ? `R$ ••••` : formatMoney(cents)}
      </span>
      {!hidden && (
        <span className="block mt-1">
          <ChangeBadge prev={prev} cur={cents} goodWhenUp={goodWhenUp} />
        </span>
      )}
    </div>
  );
}

// Entradas e saídas dos últimos 6 meses, lado a lado
function FlowBars({ month, numbers }) {
  const rows = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).map((m) => {
    const v = numbers(m).forecast.couple;
    return { m, inc: v.incomes, out: v.bills + v.expenses };
  });
  const max = Math.max(1, ...rows.flatMap((r) => [r.inc, r.out]));
  return (
    <div>
      <div className="flex items-end gap-3 h-40" aria-hidden="true">
        {rows.map((r) => (
          <div key={r.m} className="flex-1 h-full flex items-end justify-center gap-1" title={monthLabel(r.m)}>
            <div
              className="w-1/2 max-w-5 rounded-t-lg"
              style={{ height: `${Math.max(3, (r.inc / max) * 100)}%`, background: `var(--navy-2)`, opacity: r.m === month ? 1 : 0.75 }}
            />
            <div
              className="w-1/2 max-w-5 rounded-t-lg"
              style={{ height: `${Math.max(3, (r.out / max) * 100)}%`, background: `color-mix(in srgb, var(--navy-2) 35%, white)` }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3 mt-2">
        {rows.map((r) => (
          <span
            key={r.m}
            className={`flex-1 text-center text-[11px] font-semibold ${r.m === month ? `text-ink` : `text-ink/45`}`}
          >
            {monthLabel(r.m).slice(0, 3)}
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {rows.map((r) => (
          <li key={r.m}>
            {monthLabel(r.m)}: entradas {r.inc / 100} reais, saídas {r.out / 100} reais
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DashboardPage() {
  const [hidden, toggleHidden] = useHiddenValues();
  let { month } = useMonth(),
    { state, members, setPrefs } = useStore(),
    value = useMonthData(month),
    numbers = useMonthNumbers(),
    value2 = today(),
    value3 = monthOf(value2) === month,
    value4 = state.prefs.weeklySplit,
    value5 = weeksOfMonth(month).length,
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
  const byTarget = numbers(month).byTarget;
  const slices = GROUP_ORDER.map((item) => ({
    key: item,
    label: GROUP_LABELS[item],
    cents: byTarget.get(groupKey(item)) ?? 0,
    color: GROUP_COLORS[item],
  })).filter((item) => item.cents > 0);
  const sliceTotal = slices.reduce((item, item2) => item + item2.cents, 0);
  const recent = [
    ...value.data.expenses
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        id: `e-${item.id}`,
        icon: ArrowUpRightIcon,
        title: item.description,
        sub:
          state.categories.find((item2) => item2.id === item.categoryId)
            ?.name ?? `Gasto`,
        date: item.date,
        cents: -item.amountCents,
      })),
    ...value.data.incomes
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        id: `i-${item.id}`,
        icon: ArrowDownLeftIcon,
        title: `${item.description} · ${state.household.memberNames[item.uid] ?? ``}`,
        sub: `Entrada`,
        date: item.date,
        cents: item.amountCents,
      })),
    ...value.data.bills
      .filter((item) => !item.deletedAt && item.status === `paid`)
      .map((item) => ({
        id: `b-${item.id}`,
        icon: ReceiptIcon,
        title: item.name,
        sub: `Conta paga`,
        date: (item.paidAt ?? item.dueDate ?? ``).slice(0, 10),
        cents: -item.amountCents,
      })),
  ]
    .sort((date, date2) => (date2.date ?? ``).localeCompare(date.date ?? ``))
    .slice(0, 5);
  const top = goals[0];
  const pending = numbers(month).pending;
  const prevCash = prev.cash,
    abertas = pending.length;
  return (
    <div className="grid gap-5 xl:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_340px] items-start">
      {/* Coluna 1: saldo, orçamento e lançamentos */}
      <div className="space-y-5 min-w-0">
        <section className="box-strong p-5" data-tour="kpis">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink/60">
              {cur.cash < 0 ? `Faltando no mês` : `Saldo disponível`}
            </span>
            <button
              type="button"
              className="btn !p-1.5"
              onClick={toggleHidden}
              aria-label={hidden ? `Mostrar valores` : `Esconder valores`}
              title={hidden ? `Mostrar valores` : `Esconder valores`}
            >
              {hidden ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          </div>
          <p
            className={`num text-4xl sm:text-5xl font-extrabold tracking-tight mt-2 mb-3 ${cur.cash < 0 ? `text-[var(--danger-fg)]` : ``}`}
          >
            {hidden ? `R$ ••••` : formatMoney(cur.cash)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink/60 mb-5">
            {!hidden && <ChangeBadge prev={prevCash} cur={cur.cash} goodWhenUp />}
            <span>em relação a {monthLabel(addMonths(month, -1))}</span>
            <span className="w-full">
              {`Entradas − contas − gastos · `}
              {abertas ? `${abertas} ${abertas === 1 ? `conta` : `contas`} em aberto` : `contas em dia`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="btn btn-ink flex items-center justify-center gap-1.5"
              onClick={openNewExpense}
            >
              <PlusIcon size={16} strokeWidth={2.5} />
              Lançar gasto
            </button>
            <Link to="/contas" className="btn flex items-center justify-center gap-1.5">
              <ReceiptIcon size={16} />
              Ver contas
            </Link>
          </div>
        </section>

        <Panel
          tour="orcamento"
          title={plan ? `Orçamento semanal` : `Orçamento do mês`}
          icon={CalendarDaysIcon}
          className={
            (plan ? plan.current?.over : value7)
              ? `ring-2 ring-[var(--danger-fg)]/40`
              : ``
          }
        >
          {plan ? (
            <WeeklyPlanView
              plan={plan}
              available={value.available.couple}
              semEntradas={value.forecast.couple.incomes === 0}
            />
          ) : (
            <>
          <p className="text-xs text-ink/55 -mt-2 mb-3">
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
                  <span className="text-xs text-ink/55">usados</span>
                </span>
                <Money cents={result.canSpend} className="text-ink/60" />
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
          <div className="mt-4">
            <SegmentedControl
              label="Dividir por semanas"
              value={value4 ? `week` : `month`}
              onChange={(item) =>
                setPrefs({
                  weeklySplit: item === `week`,
                })
              }
              options={[
                {
                  value: `week`,
                  label: `${value5} semanas`,
                },
                {
                  value: `month`,
                  label: `Mês inteiro`,
                },
              ]}
            />
          </div>
        </Panel>

        <Panel
          title="Últimos lançamentos"
          icon={ListIcon}
          action={
            <Link
              to="/atividade"
              className="text-xs font-semibold flex items-center gap-1 text-ink/70 hover:text-ink"
            >
              Ver todos <ChevronRightIcon size={14} />
            </Link>
          }
        >
          <ul className="divide-y divide-line">
            {recent.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="size-10 shrink-0 rounded-2xl grid place-items-center bg-white/70 border border-line">
                  <item.icon size={18} strokeWidth={2} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-sm truncate">
                    {item.title}
                  </span>
                  <span className="block text-xs text-ink/55">
                    {item.sub}
                    {item.date ? ` · ${shortDate(item.date)}` : ``}
                  </span>
                </span>
                <span
                  className="num text-sm whitespace-nowrap"
                  style={{
                    color:
                      item.cents < 0 ? `var(--danger-fg)` : `var(--ok-fg)`,
                  }}
                >
                  {item.cents < 0 ? `− ` : `+ `}
                  {formatMoney(Math.abs(item.cents))}
                </span>
              </li>
            ))}
            {recent.length === 0 && (
              <li className="text-sm text-ink/55">
                Nenhum lançamento em {monthLabel(month)}.
              </li>
            )}
          </ul>
        </Panel>

        <LimitsSummary month={month} />
      </div>

      {/* Coluna 2: números do mês, categorias, regra e fluxo */}
      <div className="space-y-5 min-w-0">
        <section className="grid grid-cols-3 gap-3">
          <MiniStat icon={ArrowDownLeftIcon} label="Entradas" cents={cur.incomes} prev={prev.incomes} goodWhenUp hidden={hidden} />
          <MiniStat icon={ReceiptIcon} label="Contas" cents={cur.bills} prev={prev.bills} hidden={hidden} />
          <MiniStat icon={ArrowUpRightIcon} label="Gastos" cents={cur.expenses} prev={prev.expenses} hidden={hidden} />
        </section>

        <Panel
          tour="gastos-mes"
          title="Gastos por categoria"
          icon={PieChartIcon}
          action={
            <Link to="/analise" className="btn btn-sm">
              Análise
            </Link>
          }
        >
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <Donut slices={slices} total={sliceTotal} />
            <ul className="space-y-2.5 min-w-0 flex-1 w-full">
              {slices.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center gap-2 text-sm"
                >
                  <span
                    className="size-3 rounded-full shrink-0"
                    style={{
                      background: item.color,
                    }}
                  />

                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-ink/50">
                      {Math.round((item.cents / sliceTotal) * 100)}%
                    </span>
                  </span>
                  <Money cents={item.cents} className="text-xs" />
                </li>
              ))}
              {slices.length === 0 && (
                <li className="text-sm text-ink/55">Nada lançado ainda.</li>
              )}
            </ul>
          </div>
        </Panel>

        <RuleCard />

        <Panel
          title="Fluxo do mês"
          icon={BarChart3Icon}
          action={
            <span className="flex items-center gap-3 text-[11px] font-semibold text-ink/60">
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-full bg-[var(--navy-2)]" /> Entradas
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-full" style={{ background: `color-mix(in srgb, var(--navy-2) 35%, white)` }} /> Saídas
              </span>
            </span>
          }
        >
          <FlowBars month={month} numbers={numbers} />
        </Panel>
      </div>

      {/* Coluna 3: meta, cartões e reserva */}
      <div className="min-w-0 xl:col-span-2 2xl:col-span-1 grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-1 content-start items-start">
        <Panel
          tour="meta"
          title="Meta em destaque"
          icon={TargetIcon}
          action={
            <Link
              to="/metas"
              className="text-xs font-semibold text-ink/60 hover:text-ink"
            >
              Todas
            </Link>
          }
        >
          {top ? (
            <>
              <p className="font-bold text-lg leading-tight mb-1 flex items-center gap-2">
                {top.g.name} <MemberTag uid={top.g.owner} />
              </p>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex-1">
                  <ProgressBar
                    value={top.bal}
                    max={top.g.targetCents}
                    label={top.g.name}
                  />
                </div>
                <span className="num text-sm">
                  {Math.min(
                    100,
                    Math.round((top.bal / top.g.targetCents) * 100),
                  )}
                  %
                </span>
              </div>
              <p className="text-xs text-ink/60 mt-2">
                <Money cents={top.bal} className="text-ink" /> de{` `}
                <Money cents={top.g.targetCents} />
              </p>
            </>
          ) : (
            <p className="text-sm text-ink/55">Nenhuma meta ativa.</p>
          )}
        </Panel>

        <CardsSummary />

        <ReserveCard />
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
            <p className="text-[10px] font-bold">
              {monthLabel(item.m).slice(0, 3)}
            </p>
            <p
              className={`num text-[10px] font-normal truncate ${item.left < 0 ? `danger` : ``}`}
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
