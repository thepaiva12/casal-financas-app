import { Plus as PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { LeftoverForecast } from "../components/Previsao";
import {
  Field,
  MemberTag,
  Modal,
  Money,
  PageHeader,
  ProgressBar,
  SegmentedControl,
} from "../components/ui";
import {
  goalBalance,
  goalPlan,
  goalStatus,
  isValidInstallment,
} from "../lib/calculos";
import { DAILY_CATEGORY_ID } from "../lib/categorias";
import {
  addMonths,
  currentMonth,
  monthLabel,
  monthOf,
  today,
} from "../lib/datas";
import { parseMoney } from "../lib/dinheiro";
import { computeShares } from "../lib/divisao";
import { useMonth } from "../store/mes";
import { useMemberName, useMonthData, useStore } from "../store/store";
import { ReserveCard } from "../features/saude";
export const GOAL_STATUS_LABELS = {
  "on-track": `No ritmo`,
  behind: `! Atrasada`,
  reached: `✓ Atingida`,
  "no-deadline": `Sem prazo`,
};
export function GoalsPage() {
  let { state, members } = useStore(),
    [value, value2] = useState(`all`),
    [isOpen, isOpen2] = useState(false),
    [selectedItem, selectedItem2] = useState(null),
    value3 = currentMonth(),
    items = state.goals.filter(
      (item) =>
        !item.deletedAt &&
        item.status === `active` &&
        (value === `all` || item.owner === value),
    ),
    value4 = (item) =>
      goalBalance(
        state.goalMovements.filter((movement) => movement.goalId === item),
      ),
    value5 = (item) =>
      state.goalMovements
        .filter((item2) => !item2.deletedAt)
        .reduce(
          (item2, item3) =>
            item2 +
            (item3.kind === `deposit` ? 1 : -1) * (item3.shares[item] ?? 0),
          0,
        );
  return (
    <div>
      <PageHeader
        actions={
          <button
            className="btn btn-sm btn-ink flex items-center gap-1"
            onClick={() => isOpen2(true)}
          >
            <PlusIcon size={14} strokeWidth={2.5} />
            {` Nova meta`}
          </button>
        }
      >
        Metas
      </PageHeader>
      <div className="mb-4 max-w-xl">
        <ReserveCard />
      </div>
      <div data-tour="metas-saldos" className="grid grid-cols-3 gap-3 mb-4">
        {members.map((item) => (
          <div key={item} className="box p-3">
            <p className="label mb-1">
              <MemberTag uid={item} />
            </p>
            <Money cents={value5(item)} />
          </div>
        ))}
        <div className="box-strong p-3">
          <p className="label mb-1">{members.length > 1 ? `Casal` : `Total`}</p>
          <Money
            cents={members.reduce((item, item2) => item + value5(item2), 0)}
          />
        </div>
      </div>
      <div className="max-w-md mb-4">
        <SegmentedControl
          label="Filtro"
          value={value}
          onChange={value2}
          options={[
            {
              value: `all`,
              label: `Todas`,
            },
            ...members.map((item) => ({
              value: item,
              label: state.household.memberNames[item],
            })),
            ...(members.length > 1
              ? [
                  {
                    value: `both`,
                    label: `Casal`,
                  },
                ]
              : []),
          ]}
        />
      </div>
      {items.length > 0 &&
        (() => {
          // Soma das metas ativas (respeita o filtro)
          const alvo = items.reduce((t, g) => t + g.targetCents, 0),
            guardado = items.reduce(
              (t, g) => t + Math.min(Math.max(value4(g.id), 0), g.targetCents),
              0,
            ),
            falta = Math.max(alvo - guardado, 0),
            pct = alvo ? Math.min(100, Math.round((guardado / alvo) * 100)) : 0;
          return (
            <section data-tour="metas-soma" className="box-strong p-3 mb-4">
              <p className="label mb-2">
                {`Soma das metas · ${items.length} ${items.length === 1 ? `meta` : `metas`}`}
              </p>
              <div className="grid grid-cols-3 gap-3 mb-2">
                <div>
                  <p className="text-xs text-ink/60">Objetivo</p>
                  <Money cents={alvo} />
                </div>
                <div>
                  <p className="text-xs text-ink/60">Guardado</p>
                  <Money cents={guardado} />
                </div>
                <div>
                  <p className="text-xs text-ink/60">Falta</p>
                  <Money cents={falta} />
                </div>
              </div>
              <ProgressBar value={guardado} max={alvo} label="Soma das metas" />
              <p className="text-sm mt-1 num">{pct}% concluído</p>
            </section>
          );
        })()}
      <div className="space-y-4">
        {items.map((item) => {
          let value6 = value4(item.id),
            value7 = goalStatus(
              item.targetCents,
              value6,
              item.startMonth,
              value3,
              item.targetMonth,
            ),
            value8 = item.targetMonth
              ? goalPlan(item.targetCents, value6, value3, item.targetMonth)
              : null;
          return (
            <section key={item.id} className="box p-3">
              <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                <span className="flex items-center gap-2 font-bold">
                  {item.name}
                  {` `}
                  <MemberTag uid={item.owner} />
                </span>
                <span
                  className={`tag ${value7 === `behind` ? `tag-danger` : value7 === `no-deadline` ? `tag-dashed` : `tag-ok`}`}
                >
                  {GOAL_STATUS_LABELS[value7]}
                </span>
              </div>
              <ProgressBar
                value={value6}
                max={item.targetCents}
                label={item.name}
              />
              <div className="flex flex-wrap justify-between text-sm mt-2 gap-2">
                <span>
                  <Money cents={value6} />
                  {` de `}
                  <Money cents={item.targetCents} />
                  {` · `}
                  {Math.min(100, Math.round((value6 / item.targetCents) * 100))}
                  %
                </span>
                <span className="text-xs">
                  {item.targetMonth
                    ? `até ${monthLabel(item.targetMonth)}`
                    : `sem prazo`}
                  {value8 && value8.monthly > 0 && (
                    <>
                      {` `}
                      {`· guarde `}
                      <Money cents={value8.monthly} />
                      {`/mês (≈ `}
                      <Money cents={value8.weekly} />
                      /sem)
                    </>
                  )}
                  {!value8 && item.monthlyPlanCents && (
                    <>
                      {` `}
                      {`· plano `}
                      <Money cents={item.monthlyPlanCents} />
                      /mês
                    </>
                  )}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  className="btn btn-sm btn-ink"
                  onClick={() =>
                    selectedItem2({
                      goal: item,
                      kind: `deposit`,
                    })
                  }
                >
                  Guardar
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    selectedItem2({
                      goal: item,
                      kind: `spend`,
                    })
                  }
                  disabled={value6 <= 0}
                >
                  Usar na compra
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    selectedItem2({
                      goal: item,
                      kind: `return`,
                    })
                  }
                  disabled={value6 <= 0}
                >
                  Devolver ao caixa
                </button>
              </div>
            </section>
          );
        })}
        {items.length === 0 && (
          <p className="box p-4">
            Nenhuma meta ativa. Crie uma, como “Tênis novo”.
          </p>
        )}
      </div>
      {isOpen && <NewGoalDialog onClose={() => isOpen2(false)} />}
      {selectedItem && (
        <GoalMovementDialog
          goal={selectedItem.goal}
          kind={selectedItem.kind}
          balance={value4(selectedItem.goal.id)}
          onClose={() => selectedItem2(null)}
        />
      )}
    </div>
  );
}
export function NewGoalDialog({ onClose }) {
  let { state, members, create } = useStore(),
    value = useMemberName(),
    value2 = currentMonth(),
    [value3, value4] = useState(``),
    [value5, value6] = useState(``),
    [value7, value8] = useState(state.me),
    [value9, value10] = useState(`6`),
    [selectedItem, selectedItem2] = useState(null),
    value11 = parseMoney(value5),
    value12 = Number(value9),
    value13 = value12 > 0 ? addMonths(value2, value12 - 1) : null,
    value14 = value11 && value13 ? goalPlan(value11, 0, value2, value13) : null;
  function ee() {
    if (!value3.trim()) return selectedItem2(`Dê um nome para a meta`);
    if (value11 === null)
      return selectedItem2(`Digite o valor alvo, como 600,00`);
    if (value9 && (!Number.isInteger(value12) || value12 < 0))
      return selectedItem2(`Prazo em meses inválido`);
    create(`goals`, {
      name: value3.trim(),
      icon: null,
      targetCents: value11,
      targetMonth: value13,
      startMonth: value2,
      owner: value7,
      split:
        value7 === `both`
          ? {
              mode: `equal`,
            }
          : null,
      monthlyPlanCents: value14?.monthly ?? null,
      status: `active`,
    });
    onClose();
  }
  return (
    <Modal title="Nova meta" onClose={onClose}>
      <Field label="Nome" error={selectedItem}>
        <input
          className="field"
          placeholder="Tênis novo"
          autoFocus
          value={value3}
          onChange={(event) => {
            value4(event.target.value);
            return selectedItem2(null);
          }}
        />
      </Field>
      <Field label="Valor alvo">
        <input
          className="field num"
          inputMode="decimal"
          placeholder="600,00"
          value={value5}
          onChange={(event) => value6(event.target.value)}
        />
      </Field>
      <div className={`mb-3 ${members.length === 1 ? `hidden` : ``}`}>
        <span className="label block mb-1">De quem</span>
        {members.length > 1 && (
          <SegmentedControl
            label="De quem"
            value={value7}
            onChange={value8}
            options={[
              ...members.map((item) => ({
                value: item,
                label: value(item),
              })),
              {
                value: `both`,
                label: `Casal`,
              },
            ]}
          />
        )}
      </div>
      <Field label="Prazo em meses (0 = sem prazo)">
        <input
          className="field num"
          inputMode="numeric"
          value={value9}
          onChange={(event) => value10(event.target.value)}
        />
      </Field>
      {value14 && value13 && (
        <p className="box p-2 text-sm mb-3">
          {`Guarde `}
          <Money cents={value14.monthly} />
          {` por mês (≈ `}
          <Money cents={value14.weekly} />
          {` por semana) para chegar em `}
          {monthLabel(value13)}.
        </p>
      )}
      <button className="btn btn-ink w-full" onClick={ee}>
        Criar meta
      </button>
    </Modal>
  );
}
export function GoalMovementDialog({ goal, kind, balance, onClose }) {
  let { state, members, create } = useStore(),
    { month } = useMonth(),
    value = today(),
    value2 = monthOf(value),
    value3 = useMonthData(value2),
    [value4, value5] = useState(``),
    [name, name2] = useState(goal.name),
    [selectedItem, selectedItem2] = useState(null),
    value6 = parseMoney(value4),
    value7 = goal.owner === `both` ? `both` : goal.owner,
    result = useMemo(
      () =>
        value6 === null
          ? null
          : computeShares(value6, value7, goal.split, members, value3.incomes),
      [value6, value7, goal.split, members, value3.incomes],
    ),
    ee = {
      deposit: `Guardar em ${goal.name}`,
      spend: `Usar ${goal.name} na compra`,
      return: `Devolver de ${goal.name}`,
    }[kind],
    te = value7 === `both` ? [...members] : [value7],
    [ne, re] = useState(() =>
      Object.fromEntries(te.map((item) => [item, `salary`])),
    );
  function value8() {
    if (value6 === null || !result)
      return selectedItem2(`Digite um valor válido`);
    if (kind !== `deposit` && !isValidInstallment(balance, value6))
      return selectedItem2(`Valor maior que o saldo da meta`);
    let value9 = null;
    if (kind === `spend`) {
      value9 = create(`expenses`, {
        amountCents: value6,
        description: name.trim() || goal.name,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: goal.owner === `both` ? state.me : goal.owner,
        kind: goal.owner === `both` ? `household` : `personal`,
        shares: result,
        date: value,
        month: value2,
        fundedByGoal: goal.id,
      }).id;
    }
    create(`goalMovements`, {
      goalId: goal.id,
      kind: kind,
      amountCents: value6,
      shares: result,
      sources: kind === `spend` ? null : ne,
      date: value,
      month: value2,
      expenseId: value9,
    });
    onClose();
  }
  let ie =
    result && kind === `deposit`
      ? result
      : result && kind === `return`
        ? Object.fromEntries(
            Object.entries(result).map(([item, item2]) => [item, -item2]),
          )
        : null;
  return (
    <Modal title={ee} onClose={onClose}>
      <p className="text-sm mb-3">
        {`Saldo da meta: `}
        <Money cents={balance} />
      </p>
      <Field label="Valor" error={selectedItem}>
        <input
          className="field num text-2xl"
          inputMode="decimal"
          placeholder="0,00"
          autoFocus
          value={value4}
          onChange={(event) => {
            value5(event.target.value);
            return selectedItem2(null);
          }}
        />
      </Field>
      {kind === `spend` && (
        <Field label="O que comprou">
          <input
            className="field"
            value={name}
            onChange={(event) => name2(event.target.value)}
          />
        </Field>
      )}
      {kind !== `spend` && (
        <div className="mb-3">
          <span className="label block mb-1">
            {kind === `deposit` ? `Sai de` : `Volta para`}
          </span>
          {te.map((item) => (
            <div key={item} className="flex items-center gap-2 mb-1">
              {members.length > 1 && (
                <span className="w-16 shrink-0">
                  <MemberTag uid={item} />
                </span>
              )}
              <div className="flex-1">
                <SegmentedControl
                  label={`Centro de custo de ${state.household.memberNames[item]}`}
                  value={ne[item] ?? `salary`}
                  onChange={(item2) =>
                    re((item3) => ({
                      ...item3,
                      [item]: item2,
                    }))
                  }
                  options={[
                    {
                      value: `salary`,
                      label: `Salário`,
                    },
                    {
                      value: `freelance`,
                      label: `Freela`,
                    },
                  ]}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      {ie && (
        <LeftoverForecast
          rows={value3.preview(ie)}
          monthName={monthLabel(value2)}
        />
      )}
      {kind === `spend` && (
        <p className="text-xs mb-3">
          O gasto é pago pela meta: não desconta do caixa nem da semana, porque
          o dinheiro já foi separado.
        </p>
      )}
      {month !== value2 && (
        <p className="text-xs mb-3">
          {`Movimento lançado em `}
          {monthLabel(value2)}
          {` (mês atual).`}
        </p>
      )}
      <button className="btn btn-ink w-full" onClick={value8}>
        Confirmar
      </button>
    </Modal>
  );
}
