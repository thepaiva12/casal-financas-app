import { limit } from "firebase/firestore";
import { useMemo, useState } from "react";
import { Field, Modal, Money, ProgressBar } from "../components/ui";
import { GROUP_LABELS, categoryGroup } from "../lib/categorias";
import { formatMoney, parseMoney } from "../lib/dinheiro";
import { useStore } from "../store/store";
export const groupKey = (item) => `group:${item}`;
export function spentByCategory(item, item2) {
  let value = new Map(),
    value2 = (item3, item4) =>
      value.set(item3, (value.get(item3) ?? 0) + item4);
  for (let item3 of item)
    item3.deletedAt ||
      item3.fundedByGoal ||
      item3.viaCard ||
      (value2(item3.categoryId, item3.amountCents),
      value2(
        groupKey(categoryGroup(item2, item3.categoryId)),
        item3.amountCents,
      ));
  return value;
}
export function limitUsage(item, item2) {
  let value = item2 > 0 ? Math.round((item / item2) * 100) : 0;
  return {
    percent: value,
    level: item > item2 ? `over` : value >= 80 ? `warn` : `ok`,
  };
}
export function useSpending(item) {
  let { state } = useStore();
  return useMemo(
    () => ({
      spent: spentByCategory(
        [
          ...state.billOccurrences.filter((month) => month.month === item),
          ...state.expenses.filter((month) => month.month === item),
        ],
        state.categories,
      ),
      limits: new Map(
        state.limits
          .filter((item2) => !item2.deletedAt)
          .map((event) => [event.target, event]),
      ),
    }),
    [
      state.billOccurrences,
      state.expenses,
      state.categories,
      state.limits,
      item,
    ],
  );
}
export function limitTargetName(item, item2) {
  return item.startsWith(`group:`)
    ? GROUP_LABELS[item.slice(6)]
    : (item2.find((item3) => item3.id === item)?.name ?? item);
}
export function LimitWarning({ month, categoryId, addCents }) {
  let { state } = useStore(),
    { spent, limits } = useSpending(month);
  if (!categoryId) return null;
  let items = [
    groupKey(categoryGroup(state.categories, categoryId)),
    categoryId,
  ]
    .map((item) => {
      let amount = limits.get(item);
      if (!amount) return null;
      let value = (spent.get(item) ?? 0) + addCents;
      return {
        t: item,
        limit: amount.amountCents,
        after: value,
        ...limitUsage(value, amount.amountCents),
      };
    })
    .filter((limit2) => !!limit2 && limit2.level !== `ok`);
  return items.length === 0 ? null : (
    <div className="mb-3 space-y-1" aria-live="polite">
      {items.map((limit2) => (
        <p
          key={limit2.t}
          className={`box p-2 text-sm ${limit2.level === `over` ? `danger` : ``}`}
        >
          <b>
            {limit2.level === `over`
              ? `! Passa do limite`
              : `! Perto do limite`}
            {` de `}
            {limitTargetName(limit2.t, state.categories)}:
          </b>
          {` `}
          <Money cents={limit2.after} />
          {` de `}
          <Money cents={limit2.limit} />
          {` (`}
          {limit2.percent}%)
        </p>
      ))}
    </div>
  );
}
export function LimitButton({ month, target }) {
  let { state } = useStore(),
    { spent, limits } = useSpending(month),
    [isOpen, isOpen2] = useState(false),
    amount = limits.get(target),
    value = spent.get(target) ?? 0;
  return (
    <>
      {amount ? (
        <button
          className="w-full text-left mt-1"
          onClick={() => isOpen2(true)}
          aria-label={`Alterar limite de ${limitTargetName(target, state.categories)}`}
        >
          <ProgressBar
            value={value}
            max={amount.amountCents}
            label={`Limite de ${limitTargetName(target, state.categories)}`}
          />

          <span
            className={`text-xs ${limitUsage(value, amount.amountCents).level === `ok` ? `` : `font-bold`}`}
          >
            <Money cents={value} className="font-normal" />
            {` de `}
            <Money cents={amount.amountCents} className="font-normal" />
            {` de limite (`}
            {limitUsage(value, amount.amountCents).percent}%)
          </span>
        </button>
      ) : (
        <button
          className="text-xs underline mt-1"
          onClick={() => isOpen2(true)}
        >
          Definir limite
        </button>
      )}
      {isOpen && <LimitDialog target={target} onClose={() => isOpen2(false)} />}
    </>
  );
}
export function LimitDialog({ target, onClose }) {
  let { state, create, update, remove } = useStore(),
    amount = state.limits.find(
      (event) => event.target === target && !event.deletedAt,
    ),
    item = state.limits.find(
      (event) => event.target === target && event.deletedAt,
    ),
    [value, value2] = useState(
      amount ? formatMoney(amount.amountCents).replace(/R\$\s?/, ``) : ``,
    ),
    [selectedItem, selectedItem2] = useState(null),
    value3 = limitTargetName(target, state.categories);
  function value4() {
    let value5 = parseMoney(value);
    if (value5 === null) return selectedItem2(`Digite um valor, como 500,00`);
    if (amount) {
      update(`limits`, amount.id, {
        amountCents: value5,
      });
    } else {
      if (item) {
        update(
          `limits`,
          item.id,
          {
            amountCents: value5,
            deletedAt: null,
            deletedBy: null,
          },
          `restore`,
        );
      } else {
        create(
          `limits`,
          {
            target: target,
            amountCents: value5,
          },
          target,
        );
      }
    }
    onClose();
  }
  return (
    <Modal title={`Limite · ${value3}`} onClose={onClose}>
      <p className="text-sm mb-3">
        {`Quanto gastar no máximo por mês em `}
        {value3}. O app avisa em 80% e quando passar.
      </p>
      <Field label="Limite por mês" error={selectedItem}>
        <input
          className="field num text-2xl"
          inputMode="decimal"
          placeholder="500,00"
          autoFocus
          value={value}
          onChange={(event) => {
            value2(event.target.value);
            return selectedItem2(null);
          }}
        />
      </Field>
      <div className="flex gap-2">
        <button className="btn btn-ink flex-1" onClick={value4}>
          Salvar
        </button>
        {amount && (
          <button
            className="btn"
            onClick={() => {
              remove(`limits`, amount.id);
              return onClose();
            }}
          >
            Tirar limite
          </button>
        )}
      </div>
    </Modal>
  );
}
export function LimitsSummary({ month }) {
  let { state } = useStore(),
    { spent, limits } = useSpending(month),
    value = [...limits.values()]
      .map((event) => ({
        l: event,
        ...limitUsage(spent.get(event.target) ?? 0, event.amountCents),
      }))
      .filter((limit2) => limit2.level !== `ok`)
      .sort((item, item2) => item2.percent - item.percent);
  return value.length === 0 ? null : (
    <section className="mb-6 space-y-1">
      {value.map((limit2) => (
        <p
          key={limit2.l.id}
          className={`box p-2 text-sm font-bold ${limit2.level === `over` ? `danger` : ``}`}
        >
          {`! `}
          {limitTargetName(limit2.l.target, state.categories)}
          {`: `}
          {limit2.percent}% do limite
          {limit2.level === `over` ? ` (passou)` : ``}
        </p>
      ))}
    </section>
  );
}
