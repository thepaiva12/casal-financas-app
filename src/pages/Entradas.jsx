import {
  ChevronRight as ChevronRightIcon,
  Copy as CopyIcon,
  Plus as PlusIcon,
} from "lucide-react";
import { useState } from "react";
import { ItemDetails } from "../components/DetalhesItem";
import {
  DetailRow,
  Field,
  MemberTag,
  Modal,
  Money,
  PageHeader,
  SegmentedControl,
} from "../components/ui";
import { CopyMonthDialog } from "../features/copiarMes";
import {
  addMonths,
  dayOfMonth,
  daysInMonth,
  isValidDayInMonth,
  monthLabel,
  monthOf,
  toISODate,
} from "../lib/datas";
import { formatMoney, parseMoney } from "../lib/dinheiro";
import { useMonth } from "../store/mes";
import { useMemberName, useMonthData, useStore } from "../store/store";
import { PersonDetails } from "./Analise";
export function IncomesPage() {
  let { month } = useMonth(),
    { state, members } = useStore(),
    value = useMonthData(month),
    [selectedItem, selectedItem2] = useState(null),
    [selectedItem3, selectedItem4] = useState(null),
    [isOpen, isOpen2] = useState(false),
    [selectedItem5, selectedItem6] = useState(null),
    items = state.incomes.filter(
      (month2) => month2.month === month && !month2.deletedAt,
    ),
    expense = items.find((item) => item.id === selectedItem5);
  return (
    <div>
      <PageHeader
        actions={
          <button
            className="btn btn-sm flex items-center gap-1"
            onClick={() => isOpen2(true)}
          >
            <CopyIcon size={14} strokeWidth={2.5} />
            {` Copiar do mês anterior`}
          </button>
        }
      >
        {`Entradas · `}
        {monthLabel(month)}
      </PageHeader>
      {items.length === 0 && (
        <div className="box-strong p-4 mb-4">
          <p className="font-bold">
            {`Nenhuma entrada em `}
            {monthLabel(month)}
          </p>
          <p className="text-sm">
            Cada mês começa vazio. Lance o salário e os freelas, ou copie do mês
            anterior.
          </p>
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        {members.map((item) => (
          <section key={item} className="box" data-tour="entradas-pessoa">
            <div className="flex justify-between items-center p-3 border-b border-line">
              <MemberTag uid={item} />
              <button
                className="btn btn-sm flex items-center gap-1"
                onClick={() => selectedItem2(item)}
              >
                <PlusIcon size={14} strokeWidth={2.5} />
                {` Entrada`}
              </button>
            </div>
            {items
              .filter((member) => member.uid === item)
              .map((item2) => (
                <button
                  key={item2.id}
                  onClick={() => selectedItem6(item2.id)}
                  className="group w-full flex justify-between items-center p-2 border-b border-line text-sm text-left hover:bg-white/70 cursor-pointer"
                  title="Ver detalhes"
                >
                  <span>
                    <span className="tag mr-1">
                      {item2.kind === `salary` ? `Salário` : `Freela`}
                    </span>
                    <span className="font-semibold text-[var(--navy-2)] underline decoration-dotted decoration-1 underline-offset-4 group-hover:decoration-solid">
                      {item2.description}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Money cents={item2.amountCents} />
                    <ChevronRightIcon
                      size={15}
                      strokeWidth={2.5}
                      className="opacity-40 transition-transform group-hover:opacity-100 group-hover:translate-x-0.5"
                    />
                  </span>
                </button>
              ))}
            <div className="flex justify-between p-3 font-bold">
              <span>TOTAL</span>
              <Money cents={value.incomes[item] ?? 0} />
            </div>
            <div className="px-3 pb-3 hidden md:block">
              <p className="label">Sobra depois de contas, gastos e metas</p>
              <PersonDetails uid={item} data={value.data} />
            </div>
          </section>
        ))}
      </div>
      <div className="box-strong p-3 mt-4 flex justify-between">
        <span className="font-bold">TOTAL DO CASAL</span>
        <Money cents={value.forecast.couple.incomes} />
      </div>
      {selectedItem && (
        <IncomeForm uid={selectedItem} onClose={() => selectedItem2(null)} />
      )}
      {selectedItem3 && (
        <IncomeForm
          uid={selectedItem3.uid}
          income={selectedItem3}
          onClose={() => selectedItem4(null)}
        />
      )}
      {isOpen && (
        <CopyMonthDialog
          from={addMonths(month, -1)}
          defaultTo={month}
          only="incomes"
          onClose={() => isOpen2(false)}
        />
      )}
      {expense && (
        <ItemDetails
          coll="incomes"
          item={expense}
          title={expense.description}
          onClose={() => selectedItem6(null)}
          onEdit={() => {
            selectedItem4(expense);
            return selectedItem6(null);
          }}
        >
          <DetailRow k="Pessoa" v={<MemberTag uid={expense.uid} />} />
          <DetailRow
            k="Tipo"
            v={expense.kind === `salary` ? `Salário` : `Freela`}
          />
          <DetailRow k="Valor" v={<Money cents={expense.amountCents} />} />
          <DetailRow
            k="Data"
            v={`${expense.date.slice(8)}/${expense.date.slice(5, 7)}`}
          />
        </ItemDetails>
      )}
    </div>
  );
}
export function IncomeForm({ uid, income, onClose }) {
  let { create, update } = useStore(),
    value = useMemberName(),
    { month: value2 } = useMonth(),
    value3 = toISODate(new Date()),
    [value4, value5] = useState(income?.kind ?? `salary`),
    [value6, value7] = useState(income?.description ?? `Salário`),
    [value8, value9] = useState(
      income ? formatMoney(income.amountCents).replace(/R\$\s?/, ``) : ``,
    ),
    [value10, value11] = useState(
      income?.date ??
        (monthOf(value3) === value2 ? value3 : dayOfMonth(value2, 5)),
    ),
    value12 = income?.month ?? value2,
    [selectedItem, selectedItem2] = useState(null);
  function value13() {
    let value14 = parseMoney(value8);
    if (value14 === null)
      return selectedItem2(`Digite um valor válido, como 4.000,00`);
    if (!isValidDayInMonth(value10, value12))
      return selectedItem2(`A data tem que ser em ${monthLabel(value12)}`);
    let details = {
      kind: value4,
      description:
        value6.trim() || (value4 === `salary` ? `Salário` : `Freela`),
      amountCents: value14,
      date: value10,
    };
    if (income) {
      update(`incomes`, income.id, details);
    } else {
      create(`incomes`, {
        month: value12,
        uid: uid,
        ...details,
      });
    }
    onClose();
  }
  return (
    <Modal
      title={`${income ? `Editar entrada` : `Entrada`} de ${value(uid)} · ${monthLabel(value12)}`}
      onClose={onClose}
    >
      <div className="mb-3">
        <SegmentedControl
          label="Tipo"
          value={value4}
          onChange={(item) => {
            value5(item);
            return value7(item === `salary` ? `Salário` : ``);
          }}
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
      <Field label="Valor" error={selectedItem}>
        <input
          className="field num text-2xl"
          inputMode="decimal"
          placeholder="0,00"
          autoFocus
          value={value8}
          onChange={(event) => {
            value9(event.target.value);
            return selectedItem2(null);
          }}
        />
      </Field>
      <Field label="Descrição">
        <input
          className="field"
          placeholder="Freela vídeo igreja"
          value={value6}
          onChange={(event) => value7(event.target.value)}
        />
      </Field>
      <Field label="Data">
        <input
          type="date"
          className="field num"
          value={value10}
          min={dayOfMonth(value12, 1)}
          max={dayOfMonth(value12, daysInMonth(value12))}
          onChange={(event) => value11(event.target.value)}
        />
      </Field>
      {income && (
        <p className="text-xs mb-3">
          {`Altera só esta entrada de `}
          {monthLabel(value12)}. Os outros meses não mudam.
        </p>
      )}
      <button className="btn btn-ink w-full" onClick={value13}>
        {income ? `Salvar alteração` : `Salvar entrada`}
      </button>
    </Modal>
  );
}
