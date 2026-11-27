import {
  ChevronRight as ChevronRightIcon,
  Plus as PlusIcon,
  Upload as UploadIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ItemDetails } from "../components/DetalhesItem";
import { firstDueMonth, installmentAmounts } from "../lib/cartao";
import { LeftoverForecast } from "../components/Previsao";
import {
  DetailRow,
  Field,
  MemberTag,
  Modal,
  Money,
  PageHeader,
  SegmentedControl,
} from "../components/ui";
import { ImportStatementDialog } from "../features/importarExtrato";
import { LimitWarning } from "../features/limites";
import { goalBalance, isValidInstallment, weeklyBudget } from "../lib/calculos";
import { DAILY_CATEGORY_ID } from "../lib/categorias";
import {
  dayOfMonth,
  isValidDayInMonth,
  monthLabel,
  monthOf,
  today,
  weekdayFormatter,
} from "../lib/datas";
import { formatMoney, parseMoney } from "../lib/dinheiro";
import { splitAmount } from "../lib/divisao";
import { useMonth } from "../store/mes";
import { useMemberName, useMonthData, useStore } from "../store/store";
export function ExpenseForm({ expense, onClose }) {
  let { state, members, create, update } = useStore(),
    value = useMemberName(),
    { month } = useMonth(),
    value2 = today(),
    value3 = !!expense,
    value4 = monthOf(value2) === month ? value2 : dayOfMonth(month, 1),
    [value5, value6] = useState(
      expense ? formatMoney(expense.amountCents).replace(/R\$\s?/, ``) : ``,
    ),
    [value7, value8] = useState(expense?.description ?? ``),
    [value9, value10] = useState(expense?.kind ?? `personal`),
    [value11, value12] = useState(expense?.spentBy ?? state.me),
    [value13, ee] = useState(expense?.date ?? value4),
    [te, ne] = useState(null),
    [re, value14] = useState(expense?.fundedByGoal ?? ``),
    // cartão de crédito (só para gasto novo): compra vai para a fatura
    [cartaoId, setCartaoId] = useState(``),
    [parcelas, setParcelas] = useState(`1`),
    cartoes = (state.cards ?? []).filter((c) => !c.deletedAt),
    cartao = cartoes.find((c) => c.id === cartaoId),
    [ie, S] = useState(() =>
      Object.fromEntries(
        members.map((item) => [item, expense?.sources?.[item] ?? `salary`]),
      ),
    ),
    ae = isValidDayInMonth(value13, monthOf(value13))
      ? monthOf(value13)
      : month,
    oe = useMonthData(ae),
    C = parseMoney(value5),
    result = useMemo(
      () =>
        C === null
          ? null
          : value9 === `household`
            ? splitAmount(
                C,
                {
                  mode: `equal`,
                },
                members,
              )
            : {
                [value11]: C,
              },
      [C, value9, value11, members],
    ),
    se = value9 === `household` ? [...members] : [value11],
    ce = Object.fromEntries(se.map((item) => [item, ie[item] ?? `salary`])),
    le = expense
      ? state.goalMovements.find(
          (expense2) =>
            expense2.expenseId === expense.id && !expense2.deletedAt,
        )
      : undefined,
    ue = state.goals
      .filter((item) => !item.deletedAt && item.status === `active`)
      .map((item) => ({
        g: item,
        bal:
          goalBalance(
            state.goalMovements.filter(
              (movement) => movement.goalId === item.id,
            ),
          ) + (le?.goalId === item.id ? le.amountCents : 0),
      }))
      .filter(({ g: item, bal }) => bal > 0 || item.id === re),
    de = ue.find(({ g: item }) => item.id === re),
    fe = useMemo(() => {
      if (C === null || de || ae !== monthOf(value2)) return null;
      let items = oe.data.expenses.filter(
          (item) =>
            !item.deletedAt && !item.fundedByGoal && item.id !== expense?.id,
        ),
        value15 = weeklyBudget(
          oe.available.couple,
          monthOf(value2),
          value2,
          items,
        );
      return {
        before: value15.remaining,
        after: value15.remaining - C,
      };
    }, [C, oe, ae, value2, de, expense]);
  function pe() {
    if (C === null) return ne(`Digite um valor válido, como 12,50`);
    if (!value7.trim()) return ne(`Escreva uma descrição`);
    if (!isValidDayInMonth(value13, monthOf(value13)))
      return ne(`Data inválida`);
    if (de && !isValidInstallment(de.bal, C))
      return ne(`A meta ${de.g.name} só tem ${formatMoney(de.bal)}`);
    if (cartao) {
      create(`cardPurchases`, {
        cardId: cartao.id,
        description: value7.trim().slice(0, 120),
        amountCents: C,
        installments: Number(parcelas),
        date: value13,
        firstDueMonth: firstDueMonth(value13, cartao.closingDay, cartao.dueDay),
        payer: value9 === `household` ? `both` : value11,
        split: value9 === `household` ? { mode: `equal` } : null,
        spentBy: value11,
        kind: value9,
        categoryId: `cat-cartao`,
      });
      onClose();
      return;
    }
    let details = {
      amountCents: C,
      description: value7.trim(),
      spentBy: value11,
      kind: value9,
      shares: result,
      sources: de ? null : ce,
      date: value13,
      month: monthOf(value13),
    };
    if (expense)
      update(`expenses`, expense.id, details),
        le &&
          update(`goalMovements`, le.id, {
            amountCents: C,
            shares: result,
            date: value13,
            month: monthOf(value13),
          });
    else {
      let item = create(`expenses`, {
        ...details,
        categoryId: DAILY_CATEGORY_ID,
        fundedByGoal: de?.g.id ?? null,
      });
      if (de) {
        create(`goalMovements`, {
          goalId: de.g.id,
          kind: `spend`,
          amountCents: C,
          shares: result,
          sources: null,
          date: value13,
          month: monthOf(value13),
          expenseId: item.id,
        });
      }
    }
    onClose();
  }
  let me = expense && !expense.fundedByGoal ? expense.shares : undefined;
  return (
    <Modal
      title={value3 ? `Editar gasto · dia a dia` : `Novo gasto · dia a dia`}
      onClose={onClose}
    >
      <Field label="Valor" error={te}>
        <input
          className="field num text-3xl"
          inputMode="decimal"
          placeholder="0,00"
          autoFocus={!value3}
          value={value5}
          onChange={(event) => {
            value6(event.target.value);
            ne(null);
          }}
        />
      </Field>
      <Field label="Descrição">
        <input
          className="field"
          placeholder="Mercado"
          value={value7}
          onChange={(event) => value8(event.target.value)}
        />
      </Field>
      <div
        className={`grid grid-cols-2 gap-3 mb-3 ${members.length === 1 ? `hidden` : ``}`}
      >
        <div>
          <span className="label block mb-1">Quem gastou</span>
          <SegmentedControl
            label="Quem gastou"
            value={value11}
            onChange={value12}
            options={members.map((item) => ({
              value: item,
              label: value(item),
            }))}
          />
        </div>
        <div>
          <span className="label block mb-1">Tipo</span>
          <SegmentedControl
            label="Tipo"
            value={value9}
            onChange={value10}
            options={[
              {
                value: `personal`,
                label: `Pessoal`,
              },
              {
                value: `household`,
                label: `Da casa`,
              },
            ]}
          />
        </div>
      </div>
      <Field label="Data">
        <input
          type="date"
          className="field num"
          value={value13}
          onChange={(event) => ee(event.target.value)}
        />
      </Field>
      {!value3 && cartoes.length > 0 && !re && (
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label="Pagar com">
            <select
              className="field"
              value={cartaoId}
              onChange={(event) => setCartaoId(event.target.value)}
            >
              <option value="">Dinheiro, Pix ou débito</option>
              {cartoes.map((c) => (
                <option key={c.id} value={c.id}>
                  Cartão {c.name}
                </option>
              ))}
            </select>
          </Field>
          {cartao && (
            <Field label="Parcelas">
              <select
                className="field"
                value={parcelas}
                onChange={(event) => setParcelas(event.target.value)}
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}×
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      )}
      {cartao && C !== null && isValidDayInMonth(value13, monthOf(value13)) && (
        <p className="box p-3 text-sm mb-3">
          {(() => {
            const mes = firstDueMonth(value13, cartao.closingDay, cartao.dueDay);
            const n = Number(parcelas);
            return (
              <>
                Cai na fatura de <b>{monthLabel(mes)}</b> (vence dia{" "}
                {cartao.dueDay})
                {n > 1 && (
                  <>
                    {" "}
                    em <b>{n}×</b> de{" "}
                    <Money cents={installmentAmounts(C, n)[1]} />
                  </>
                )}
                . A fatura entra em Contas e desconta do caixa no mês em que
                vence.
              </>
            );
          })()}
        </p>
      )}
      {cartao ? null : value3 && expense.fundedByGoal ? (
        <p className="box p-2 text-sm mb-3">
          {`Pago pela meta `}
          {state.goals.find((item) => item.id === expense.fundedByGoal)?.name}.
          O saldo da meta acompanha o novo valor.
        </p>
      ) : (
        !value3 &&
        ue.length > 0 && (
          <Field label="Pagar com meta (opcional)">
            <select
              className="field"
              value={re}
              onChange={(event) => {
                value14(event.target.value);
                return ne(null);
              }}
            >
              <option value="">Não, sai do caixa</option>
              {ue.map(({ g: item, bal }) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {` · saldo `}
                  {formatMoney(bal)}
                </option>
              ))}
            </select>
          </Field>
        )
      )}
      {!de && !cartao && (
        <div className="mb-3">
          <span className="label block mb-1">Sai de</span>
          {se.map((item) => (
            <div key={item} className="flex items-center gap-2 mb-1">
              {members.length > 1 && (
                <span className="w-16 shrink-0">
                  <MemberTag uid={item} />
                </span>
              )}
              <div className="flex-1">
                <SegmentedControl
                  label={`De onde sai o dinheiro de ${value(item)}`}
                  value={ce[item]}
                  onChange={(item2) =>
                    S((item3) => ({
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
      {de && C !== null && (
        <div
          className={`box p-3 mb-4 text-sm ${C > de.bal ? `danger` : ``}`}
          aria-live="polite"
        >
          <p className="font-bold">
            {`Pago pela meta `}
            {de.g.name}
          </p>
          <p>
            {`Saldo da meta: `}
            <Money cents={de.bal} />
            {` → `}
            <Money cents={de.bal - C} />
          </p>
          <p className="text-xs mt-1">
            Não desconta do caixa nem da semana: o dinheiro já tinha sido
            guardado.
          </p>
        </div>
      )}
      {result && !de && !cartao && (
        <LeftoverForecast
          rows={oe.preview(result, me)}
          monthName={monthLabel(ae)}
        />
      )}
      {C !== null && !de && !cartao && (
        <LimitWarning
          month={ae}
          categoryId="cat-dia-a-dia"
          addCents={C - (me ? expense.amountCents : 0)}
        />
      )}
      {fe && !cartao && (
        <div
          className={`box p-2 mb-4 flex justify-between text-sm ${fe.after < 0 ? `danger` : ``}`}
        >
          <span className="font-bold">
            {members.length > 1
              ? `Resta na semana (os dois)`
              : `Resta na semana`}
          </span>
          <span>
            <Money cents={fe.before} />
            {` → `}
            <Money cents={fe.after} />
          </span>
        </div>
      )}
      <button className="btn btn-ink w-full" onClick={pe}>
        {value3 ? `Salvar alteração` : `Salvar gasto`}
      </button>
    </Modal>
  );
}
export function ExpensesPage() {
  let { month } = useMonth(),
    { state, members, remove } = useStore();
  useMonthData(month);
  let [isOpen, isOpen2] = useState(false),
    [isOpen3, isOpen4] = useState(false),
    [selectedItem, selectedItem2] = useState(null),
    [value, value2] = useState(`all`),
    [selectedItem3, selectedItem4] = useState(null),
    value3 = state.expenses
      .filter(
        (month2) =>
          month2.month === month &&
          !month2.deletedAt &&
          (value === `all` || month2.spentBy === value),
      )
      .sort(
        (date, date2) =>
          date2.date.localeCompare(date.date) ||
          date2.createdAt.localeCompare(date.createdAt),
      ),
    result = useMemo(() => {
      let value4 = new Map();
      for (let date of value3)
        value4.set(date.date, [...(value4.get(date.date) ?? []), date]);
      return [...value4.entries()];
    }, [value3]),
    expense = state.expenses.find((item) => item.id === selectedItem3);
  return (
    <div>
      <PageHeader
        actions={
          <>
            <button
              className="btn btn-sm hidden md:flex items-center gap-1"
              onClick={() => isOpen4(true)}
            >
              <UploadIcon size={14} strokeWidth={2.5} />
              {` Importar extrato`}
            </button>
            <button
              className="btn btn-sm btn-ink flex items-center gap-1"
              onClick={() => isOpen2(true)}
            >
              <PlusIcon size={14} strokeWidth={2.5} />
              {` Gasto`}
            </button>
          </>
        }
      >
        {`Gastos do dia a dia · `}
        {monthLabel(month)}
      </PageHeader>
      <div className="max-w-sm mb-4">
        <SegmentedControl
          label="Filtrar por pessoa"
          value={value}
          onChange={value2}
          options={[
            {
              value: `all`,
              label: `Todos`,
            },
            ...members.map((item) => ({
              value: item,
              label: state.household.memberNames[item],
            })),
          ]}
        />
      </div>
      {result.map(([item, item2]) => (
        <section key={item} className="mb-4">
          <div className="flex justify-between label mb-1">
            <span>
              {weekdayFormatter
                .format(new Date(`${item}T12:00:00Z`))
                .replace(`.`, ``)}
            </span>
            <Money
              cents={item2.reduce(
                (item3, amount) => item3 + amount.amountCents,
                0,
              )}
            />
          </div>
          <div className="box">
            {item2.map((item3) => (
              <button
                key={item3.id}
                onClick={() => selectedItem4(item3.id)}
                className="group w-full flex justify-between items-center gap-2 p-2 border-b border-line last:border-b-0 text-sm text-left hover:bg-white/70 cursor-pointer"
                title="Ver detalhes"
              >
                <span className="flex flex-wrap items-center gap-1">
                  <b className="text-[var(--navy-2)] underline decoration-dotted decoration-1 underline-offset-4 group-hover:decoration-solid">
                    {item3.description}
                  </b>
                  <span
                    className={`tag ${item3.kind === `household` ? `tag-both` : ``}`}
                  >
                    {item3.kind === `household` ? (
                      <span>Da casa</span>
                    ) : (
                      `Pessoal`
                    )}
                  </span>
                  <MemberTag uid={item3.spentBy} />
                  {item3.fundedByGoal && (
                    <span className="tag tag-dashed">Pago pela meta</span>
                  )}
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  <Money cents={item3.amountCents} />
                  <ChevronRightIcon
                    size={15}
                    strokeWidth={2.5}
                    className="opacity-40 transition-transform group-hover:opacity-100 group-hover:translate-x-0.5"
                  />
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {value3.length === 0 && (
        <p className="box p-4">
          {`Nenhum gasto em `}
          {monthLabel(month)}.
        </p>
      )}
      {isOpen && <ExpenseForm onClose={() => isOpen2(false)} />}
      {isOpen3 && <ImportStatementDialog onClose={() => isOpen4(false)} />}
      {selectedItem &&
        state.expenses.find((item) => item.id === selectedItem) && (
          <ExpenseForm
            expense={state.expenses.find((item) => item.id === selectedItem)}
            onClose={() => selectedItem2(null)}
          />
        )}
      {expense && (
        <ItemDetails
          coll="expenses"
          item={expense}
          title={expense.description}
          shareText={`🧾 Lancei ${expense.description}: ${formatMoney(expense.amountCents)} (${expense.kind === `household` ? `da casa` : `pessoal`}).`}
          onClose={() => selectedItem4(null)}
          onEdit={() => {
            selectedItem2(expense.id);
            return selectedItem4(null);
          }}
          onDelete={() => {
            remove(`expenses`, expense.id);
            // gasto pago com meta: o dinheiro volta para a meta
            for (const mov of state.goalMovements)
              if (mov.expenseId === expense.id && !mov.deletedAt)
                remove(`goalMovements`, mov.id);
            selectedItem4(null);
          }}
        >
          <DetailRow k="Valor" v={<Money cents={expense.amountCents} />} />
          <DetailRow k="Quem gastou" v={<MemberTag uid={expense.spentBy} />} />
          <DetailRow
            k="Tipo"
            v={expense.kind === `household` ? `Da casa (dividido)` : `Pessoal`}
          />

          <DetailRow
            k="Data"
            v={`${expense.date.slice(8)}/${expense.date.slice(5, 7)}`}
          />
        </ItemDetails>
      )}
    </div>
  );
}
