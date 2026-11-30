import { useMemo, useState } from "react";
import { LineItem, Modal, SegmentedControl } from "../components/ui";
import { incomeByMember, nextInstallment } from "../lib/calculos";
import {
  addMonths,
  clampDay,
  dayNumber,
  dayOfMonth,
  daysInMonth,
  monthLabel,
} from "../lib/datas";
import { computeShares } from "../lib/divisao";
import { useStore } from "../store/store";
export const activeOnly = (item) => item.filter((item2) => !item2.deletedAt);
export function planCopy(item) {
  let details = {
      createOccurrences: [],
      updateOccurrences: [],
      removeOccurrences: [],
      createIncomes: [],
      removeIncomes: [],
      skippedLastInstallment: 0,
    },
    { members, to, mode } = item,
    value = activeOnly(item.targetIncomes);
  if (item.include.incomes) {
    if (mode === `replace`) {
      details.removeIncomes = value.map((item2) => item2.id);
      value = [];
    }
    for (let member of activeOnly(item.sourceIncomes)) {
      let value3 = value.some(
        (member2) =>
          member2.uid === member.uid &&
          member2.kind === member.kind &&
          member2.description === member.description,
      );
      if (!(mode === `merge` && value3)) {
        details.createIncomes.push({
          month: to,
          uid: member.uid,
          kind: member.kind,
          description: member.description,
          amountCents: member.amountCents,
          date: dayOfMonth(
            to,
            Math.min(dayNumber(member.date), daysInMonth(to)),
          ),
        });
      }
    }
  }
  let value2 = incomeByMember({
    members: members,
    incomes: [...value, ...details.createIncomes].map((member) => ({
      uid: member.uid,
      amountCents: member.amountCents,
    })),
  });
  if (item.include.bills) {
    let value3 = new Set();
    for (let occurrence of activeOnly(item.sourceOccurrences)) {
      if (occurrence.cardId) continue; // fatura do cartão é automática
      let value4 = nextInstallment(
        occurrence.installmentNumber,
        occurrence.installmentTotal,
      );
      if (value4 === `end`) {
        details.skippedLastInstallment++;
        continue;
      }
      let value5 = `${occurrence.billId}_${to}`;
      value3.add(value5);
      let value6 =
          item.bills.find((item3) => item3.id === occurrence.billId)?.dueDay ??
          dayNumber(occurrence.dueDate),
        details2 = {
          name: occurrence.name,
          categoryId: occurrence.categoryId,
          payer: occurrence.payer,
          split: occurrence.split,
          sources: occurrence.sources ?? null,
          viaCard: occurrence.viaCard ?? null,
          amountCents: occurrence.amountCents,
          shares: computeShares(
            occurrence.amountCents,
            occurrence.payer,
            occurrence.split,
            members,
            value2,
          ),
          installmentNumber: value4,
          installmentTotal: occurrence.installmentTotal,
          dueDate: clampDay(to, value6),
          status: `pending`,
          paidAt: null,
          paidBy: null,
          clonedFrom: occurrence.id,
        },
        item2 = item.targetOccurrences.find((item3) => item3.id === value5);
      if (item2) {
        if (mode === `replace` || item2.deletedAt) {
          details.updateOccurrences.push({
            id: value5,
            patch: {
              ...details2,
              deletedAt: null,
              deletedBy: null,
            },
          });
        }
      } else {
        details.createOccurrences.push({
          id: value5,
          draft: {
            billId: occurrence.billId,
            month: to,
            ...details2,
          },
        });
      }
    }
    if (mode === `replace`) {
      details.removeOccurrences = activeOnly(item.targetOccurrences)
        // fatura do cartão é automática: "substituir" não apaga (paga sumiria)
        .filter((item2) => !item2.cardId && !value3.has(item2.id))
        .map((item2) => item2.id);
    }
  }
  return details;
}
export function CopyMonthDialog({ from, defaultTo, only, onClose }) {
  let { state, members, create, update, remove, logEvent } = useStore(),
    [value, value2] = useState(defaultTo ?? addMonths(from, 1)),
    [value3, value4] = useState(only !== `incomes`),
    [isEnabled, isEnabled2] = useState(true),
    [value5, value6] = useState(`merge`),
    result = useMemo(
      () =>
        planCopy({
          members: members,
          from: from,
          to: value,
          include: {
            bills: value3,
            incomes: isEnabled,
          },
          mode: value5,
          bills: state.bills,
          sourceOccurrences: state.billOccurrences.filter(
            (month) => month.month === from,
          ),
          targetOccurrences: state.billOccurrences.filter(
            (month) => month.month === value,
          ),
          sourceIncomes: state.incomes.filter((month) => month.month === from),
          targetIncomes: state.incomes.filter((month) => month.month === value),
        }),
      [members, from, value, value3, isEnabled, value5, state],
    ),
    value7 =
      state.billOccurrences.some(
        (month) => month.month === value && !month.deletedAt,
      ) ||
      state.incomes.some((month) => month.month === value && !month.deletedAt),
    ee =
      result.createOccurrences.length +
      result.updateOccurrences.length +
      result.createIncomes.length;
  function te() {
    result.removeIncomes.forEach((item) => remove(`incomes`, item));
    result.removeOccurrences.forEach((item) => remove(`billOccurrences`, item));
    result.createIncomes.forEach((item) => create(`incomes`, item));
    result.createOccurrences.forEach(({ id, draft }) =>
      create(`billOccurrences`, draft, id),
    );
    result.updateOccurrences.forEach(({ id, patch }) =>
      update(`billOccurrences`, id, patch),
    );
    logEvent(`${monthLabel(from)} → ${monthLabel(value)}`, `clone`, {
      fromMonth: from,
      toMonth: value,
      bills: result.createOccurrences.length + result.updateOccurrences.length,
      incomes: result.createIncomes.length,
    });
    onClose();
  }
  let ne = (item) =>
    state.billOccurrences.find((item2) => item2.id === item)?.name ?? item;
  return (
    <Modal
      title={
        only === `incomes` ? `Copiar entradas` : `Clonar ${monthLabel(from)}`
      }
      onClose={onClose}
    >
      <div className="flex justify-between items-center mb-3">
        <span className="label">Para</span>
        <div className="flex items-center gap-1 num text-sm">
          <button
            className="box px-2"
            aria-label="Mês anterior"
            onClick={() => value2(addMonths(value, -1))}
          >
            ‹
          </button>
          <span className="px-2">{monthLabel(value)}</span>
          <button
            className="box px-2"
            aria-label="Próximo mês"
            onClick={() => value2(addMonths(value, 1))}
          >
            ›
          </button>
        </div>
      </div>
      {only !== `incomes` && (
        <div className="flex gap-4 mb-3 text-sm font-bold">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={value3}
              onChange={(event) => value4(event.target.checked)}
              className="w-4 h-4 accent-ink"
            />

            {` CONTAS`}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(event) => isEnabled2(event.target.checked)}
              className="w-4 h-4 accent-ink"
            />

            {` ENTRADAS`}
          </label>
        </div>
      )}
      {value7 && (
        <div className="mb-3">
          <p className="label mb-1">
            {monthLabel(value)}
            {` já tem itens`}
          </p>
          <SegmentedControl
            label="Modo"
            value={value5}
            onChange={value6}
            options={[
              {
                value: `merge`,
                label: `Juntar`,
              },
              {
                value: `replace`,
                label: `Substituir`,
              },
            ]}
          />
        </div>
      )}
      <div className="box mb-3 max-h-64 overflow-y-auto">
        {result.createOccurrences.map(({ id, draft }) => (
          <LineItem
            key={id}
            name={draft.name}
            extra={
              draft.installmentNumber
                ? `${draft.installmentNumber}/${draft.installmentTotal}`
                : `conta`
            }
            cents={draft.amountCents}
          />
        ))}
        {result.updateOccurrences.map(({ id, patch }) => (
          <LineItem
            key={id}
            name={ne(id)}
            extra="substitui"
            cents={patch.amountCents ?? 0}
          />
        ))}
        {result.createIncomes.map((expense, item) => (
          <LineItem
            key={item}
            name={`${expense.description} · ${state.household.memberNames[expense.uid]}`}
            extra="entrada"
            cents={expense.amountCents}
          />
        ))}
        {ee === 0 && <p className="p-3 text-sm">Nada novo para copiar.</p>}
      </div>
      <p className="text-xs mb-1">
        Gastos do dia a dia não são copiados. Contas entram como “a pagar”.
      </p>
      {result.skippedLastInstallment > 0 && (
        <p className="text-xs mb-1">
          {result.skippedLastInstallment}
          {` parcela(s) terminaram e não serão copiadas.`}
        </p>
      )}
      {result.removeOccurrences.length + result.removeIncomes.length > 0 && (
        <p className="text-xs font-bold mb-1">
          {`! `}
          {result.removeOccurrences.length + result.removeIncomes.length}
          {` item(ns) de `}
          {monthLabel(value)}
          {` vão para a lixeira.`}
        </p>
      )}
      <button
        className="btn btn-ink w-full mt-3"
        onClick={te}
        disabled={ee === 0}
      >
        {`Copiar `}
        {ee}
        {` `}
        {ee === 1 ? `item` : `itens`}
      </button>
    </Modal>
  );
}
