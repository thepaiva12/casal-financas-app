import { RuleCard } from "../features/saude";
import {
  ChevronDown as ChevronDownIcon,
  ChevronRight as ChevronRightIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  MemberTag,
  Money,
  PageHeader,
  ProgressBar,
  SegmentedControl,
} from "../components/ui";
import { LimitButton, groupKey } from "../features/limites";
import { personBreakdown } from "../lib/calculos";
import { GROUP_LABELS, GROUP_ORDER, categoryGroup } from "../lib/categorias";
import { monthLabel } from "../lib/datas";
import { useMonth } from "../store/mes";
import { useMonthData, useStore } from "../store/store";
import { MonthSummary } from "./Painel";
export function AnalysisPage() {
  let { month } = useMonth(),
    [value, value2] = useState(`month`);
  return (
    <div className="max-w-3xl">
      <PageHeader>
        {`Análise · `}
        {monthLabel(month)}
      </PageHeader>
      <div className="mb-5">
        <SegmentedControl
          label="Parte da análise"
          tour="analise-aba"
          value={value}
          onChange={value2}
          options={[
            {
              value: `month`,
              label: `Mês`,
            },
            {
              value: `where`,
              label: `Para onde foi`,
            },
            {
              value: `evolution`,
              label: `Evolução`,
            },
          ]}
        />
      </div>
      <div data-tour="analise-conteudo">
        {value === `month` && (
          <>
            <PerPersonLeftover />
            <div className="mt-4">
              <RuleCard />
            </div>
          </>
        )}
        {value === `where` && <CategoryBreakdown />}
        {value === `evolution` && (
          <MonthSummary month={month} part="evolution" />
        )}
      </div>
    </div>
  );
}
export function PerPersonLeftover() {
  let { month } = useMonth(),
    { members } = useStore(),
    value = useMonthData(month);
  return (
    <>
      <MonthSummary month={month} part="summary" />
      <section className="box p-4">
        <p className="label mb-2">Quanto sobra de cada um</p>
        <div className="space-y-3">
          {members.map((item) => (
            <div key={item}>
              <div className="flex justify-between items-center gap-2">
                <MemberTag uid={item} />
                <Money
                  cents={value.forecast.person[item].cash}
                  className={
                    value.forecast.person[item].cash < 0 ? `danger px-1` : ``
                  }
                />
              </div>
              <PersonDetails uid={item} data={value.data} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
export function CategoryBreakdown() {
  let { month } = useMonth(),
    { state } = useStore(),
    value = useMonthData(month),
    [selectedItem, selectedItem2] = useState(null),
    result = useMemo(() => {
      let value3 = new Map(),
        value4 = (item, item2) =>
          value3.set(item, (value3.get(item) ?? 0) + item2);
      for (let month2 of state.billOccurrences)
        month2.month === month &&
          !month2.deletedAt &&
          !month2.viaCard &&
          value4(month2.categoryId, month2.amountCents);
      for (let month2 of state.expenses)
        month2.month === month &&
          !month2.deletedAt &&
          !month2.fundedByGoal &&
          value4(month2.categoryId, month2.amountCents);
      return GROUP_ORDER.map((item) => {
        let value5 = [...value3.entries()]
          .filter(([item2]) => categoryGroup(state.categories, item2) === item)
          .map(([item2, item3]) => ({
            id: item2,
            name:
              state.categories.find((item4) => item4.id === item2)?.name ?? `—`,
            v: item3,
          }))
          .sort((item2, item3) => item3.v - item2.v);
        return {
          group: item,
          total: value5.reduce((item2, item3) => item2 + item3.v, 0),
          cats: value5,
        };
      }).filter((item) => item.total > 0);
    }, [month, state.billOccurrences, state.expenses, state.categories]),
    value2 = value.forecast.couple.incomes;
  return result.length === 0 ? (
    <p className="box p-4">
      {`Nada lançado em `}
      {monthLabel(month)}.
    </p>
  ) : (
    <section className="box divide-y divide-line">
      {result.map((item) => {
        let value3 = selectedItem === item.group;
        return (
          <div key={item.group} className="p-3">
            <button
              className="w-full text-left"
              onClick={() => selectedItem2(value3 ? null : item.group)}
              aria-expanded={value3}
            >
              <div className="flex justify-between items-baseline gap-2 text-sm font-bold">
                <span className="flex items-center gap-1">
                  {value3 ? (
                    <ChevronDownIcon size={16} strokeWidth={2.5} />
                  ) : (
                    <ChevronRightIcon size={16} strokeWidth={2.5} />
                  )}
                  {GROUP_LABELS[item.group]}
                </span>
                <span className="flex items-baseline gap-2">
                  <Money cents={item.total} />
                  {value2 > 0 && (
                    <span className="num text-xs font-normal">
                      {Math.round((item.total / value2) * 100)}%
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-1">
                <ProgressBar
                  value={item.total}
                  max={value2}
                  label={GROUP_LABELS[item.group]}
                />
              </div>
            </button>
            <LimitButton month={month} target={groupKey(item.group)} />
            {value3 && (
              <div className="mt-2 space-y-1">
                {item.cats.map((item2) => (
                  <div key={item2.id} className="pl-5">
                    <div className="flex justify-between text-xs">
                      <span>{item2.name}</span>
                      <Money cents={item2.v} className="font-normal" />
                    </div>
                    {item.group !== `daily` && (
                      <LimitButton month={month} target={item2.id} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <p className="p-3 text-xs">
        % = quanto das entradas do mês foi para cada grupo. Toque no grupo para
        ver as categorias.
      </p>
    </section>
  );
}
export function PersonDetails({ uid, data }) {
  let value = personBreakdown(data, uid);
  return (
    <div className="text-xs mt-1 grid grid-cols-2 gap-2">
      {[`salary`, `freelance`].map((item) => (
        <span key={item} className={value[item].left < 0 ? `danger px-1` : ``}>
          {item === `salary` ? `Salário` : `Freela`}
          {`: sobra `}
          <Money cents={value[item].left} />
        </span>
      ))}
    </div>
  );
}
