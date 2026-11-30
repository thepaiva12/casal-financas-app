import {
  CreditCard as CreditCardIcon,
  ChevronRight as ChevronRightIcon,
  Bell as BellIcon,
  CalendarPlus as CalendarPlusIcon,
  Check as CheckIcon,
  Clock as ClockIcon,
  Receipt as ReceiptIcon,
  Scale as ScaleIcon,
  Search as SearchIcon,
  Sigma as SigmaIcon,
  X as XIcon,
  Copy as CopyIcon,
  Download as DownloadIcon,
  Paperclip as PaperclipIcon,
  Pencil as PencilIcon,
  Plus as PlusIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ReceiptPicker, ReceiptPreview } from "../components/Comprovante";
import { ItemDetails } from "../components/DetalhesItem";
import { LeftoverForecast } from "../components/Previsao";
import {
  DetailRow,
  Field,
  MemberTag,
  Modal,
  Money,
  PageHeader,
  SegmentedControl,
  StatusTag,
} from "../components/ui";
import { CopyMonthDialog } from "../features/copiarMes";
import { LimitWarning } from "../features/limites";
import { incomeByMember, personBreakdown } from "../lib/calculos";
import { GROUP_LABELS, GROUP_ORDER } from "../lib/categorias";
import { receiptSafe, useReceiptPicker } from "../lib/comprovante";
import {
  addMonths,
  clampDay,
  monthLabel,
  monthsBetween,
  today,
} from "../lib/datas";
import { formatMoney, parseMoney } from "../lib/dinheiro";
import { SplitError, computeShares } from "../lib/divisao";
import { buildIcs, googleCalendarLink } from "../lib/lembrete";
import { useNavigate } from "react-router";
import { useMonth } from "../store/mes";
import { useMemberName, useMonthData, useStore } from "../store/store";
// Clicar em qualquer parte da linha abre os detalhes, menos nos botões dela
const abreSeNaoForBotao = (abrir) => (event) => {
  if (!event.target.closest(`button,a,input,select,label`)) abrir();
};
// Nome da conta com cara de link: cor de destaque, sublinhado e seta
function NomeClicavel({ occ, onOpen, className = `` }) {
  return (
    <button
      className={`group inline-flex items-center gap-1 text-left font-semibold text-[var(--navy-2)] hover:text-ink min-w-0 ${className}`}
      onClick={onOpen}
      title="Ver detalhes"
    >
      <span className="truncate pb-1 -mb-1 underline decoration-dotted decoration-1 underline-offset-4 group-hover:decoration-solid">
        {occ.name}
      </span>
      {occ.receiptId && (
        <PaperclipIcon
          size={12}
          className="shrink-0"
          aria-label="tem comprovante"
        />
      )}
      <ChevronRightIcon
        size={15}
        strokeWidth={2.5}
        className="shrink-0 opacity-50 transition-transform group-hover:opacity-100 group-hover:translate-x-0.5"
      />
    </button>
  );
}
export function isRepeatingBill(item, occurrence) {
  let item2 = item.state.bills.find((item3) => item3.id === occurrence.billId);
  return !!item2 && (item2.recurring || !!item2.installments);
}
export function futureOccurrences(item, occurrence) {
  return item.state.billOccurrences.filter(
    (occurrence2) =>
      occurrence2.billId === occurrence.billId &&
      occurrence2.month >= occurrence.month &&
      !occurrence2.deletedAt,
  );
}
export function billRepeatInfo(item, occurrence) {
  let item2 = item.state.bills.find((item3) => item3.id === occurrence.billId);
  return item2?.installments || occurrence.installmentNumber
    ? {
        kind: `installments`,
        total: occurrence.installmentTotal ?? item2?.installments?.total ?? 2,
        current: occurrence.installmentNumber ?? 1,
      }
    : item2?.recurring
      ? {
          kind: `recurring`,
        }
      : {
          kind: `once`,
        };
}
export const sameRepeat = (item, item2) =>
  item.kind === item2.kind &&
  (item.kind !== `installments` ||
    (item2.kind === `installments` &&
      item.total === item2.total &&
      item.current === item2.current));
export function saveBillChanges(item, item2, amount, item3, item4) {
  let { state, members, update, remove } = item,
    value = (item5) =>
      computeShares(
        amount.amountCents,
        amount.payer,
        amount.split,
        members,
        incomeByMember({
          members: members,
          incomes: state.incomes.filter((month) => month.month === item5),
        }),
      ),
    value2 = (month) => ({
      name: amount.name,
      categoryId: amount.categoryId,
      viaCard: amount.viaCard ?? null,
      payer: amount.payer,
      split: amount.split,
      sources: amount.sources,
      amountCents: amount.amountCents,
      shares: value(month.month),
      dueDate: clampDay(month.month, amount.dueDay),
    }),
    value3 = !!item4 && !sameRepeat(item4, billRepeatInfo(item, item2));
  if (item3 === `this` && !value3)
    return update(`billOccurrences`, item2.id, value2(item2));
  let details = {};
  if (item3 === `future`) {
    Object.assign(details, {
      name: amount.name,
      categoryId: amount.categoryId,
      viaCard: amount.viaCard ?? null,
      payer: amount.payer,
      split: amount.split,
      sources: amount.sources,
      amountCents: amount.amountCents,
      dueDay: amount.dueDay,
    });
  }
  if (value3 && item4) {
    if (item4.kind === `once`) {
      Object.assign(details, {
        recurring: false,
        installments: null,
        endMonth: item2.month,
      });
    }
    if (item4.kind === `recurring`) {
      Object.assign(details, {
        recurring: true,
        installments: null,
        startMonth: item2.month,
        endMonth: null,
      });
    }
    if (item4.kind === `installments`) {
      Object.assign(details, {
        recurring: false,
        installments: {
          total: item4.total,
          start: item4.current,
        },
        startMonth: item2.month,
        endMonth: null,
      });
    }
  }
  if (
    Object.keys(details).length &&
    state.bills.some((item5) => item5.id === item2.billId)
  ) {
    update(`bills`, item2.billId, details);
  }
  for (let item5 of futureOccurrences(item, item2)) {
    let value4 =
      item5.id === item2.id ||
      (item3 === `future` && item5.status === `pending`)
        ? value2(item5)
        : {};
    if (value3 && item4) {
      let value5 = monthsBetween(item2.month, item5.month);
      if (item4.kind === `once`) {
        if (value5 > 0) {
          remove(`billOccurrences`, item5.id);
          continue;
        }
        Object.assign(value4, {
          installmentNumber: null,
          installmentTotal: null,
        });
      }
      if (
        (item4.kind === `recurring` &&
          Object.assign(value4, {
            installmentNumber: null,
            installmentTotal: null,
          }),
        item4.kind === `installments`)
      ) {
        let value6 = item4.current + value5;
        if (value6 > item4.total) {
          remove(`billOccurrences`, item5.id);
          continue;
        }
        Object.assign(value4, {
          installmentNumber: value6,
          installmentTotal: item4.total,
        });
      }
    }
    if (Object.keys(value4).length) {
      update(`billOccurrences`, item5.id, value4);
    }
  }
}
export function deleteBill(item, item2, item3) {
  let { remove, update } = item;
  if (item3 === `this`) return remove(`billOccurrences`, item2.id);
  update(`bills`, item2.billId, {
    endMonth: addMonths(item2.month, -1),
  });
  for (let item4 of futureOccurrences(item, item2))
    remove(`billOccurrences`, item4.id);
}
export function BillForm({ occurrence, onClose }) {
  let value = useStore(),
    { state, members, create } = value,
    value2 = useMemberName(),
    { month } = useMonth(),
    value3 = useMonthData(month),
    value4 = !!occurrence,
    [value5, value6] = useState(occurrence?.name ?? ``),
    [value7, value8] = useState(
      occurrence
        ? formatMoney(occurrence.amountCents).replace(/R\$\s?/, ``)
        : ``,
    ),
    [value9, value10] = useState(occurrence?.categoryId ?? ``),
    [value11, value12] = useState(occurrence?.payer ?? state.me),
    // conta paga no cartão: entra na fatura dele
    [viaCard, setViaCard] = useState(occurrence?.viaCard ?? ``),
    cartoes = (state.cards ?? []).filter((c) => !c.deletedAt),
    [value13, value14] = useState(occurrence?.split?.mode ?? `equal`),
    [ee, te] = useState(() => {
      let value17 = occurrence?.split?.fixed?.[members[0]];
      return value17 ? formatMoney(value17).replace(/R\$\s?/, ``) : ``;
    }),
    ne = !!occurrence && isRepeatingBill(value, occurrence),
    [re, value15] = useState(`this`),
    [ie, S] = useState(() =>
      Object.fromEntries(
        members.map((item) => [item, occurrence?.sources?.[item] ?? `salary`]),
      ),
    ),
    [ae, oe] = useState(
      String(occurrence ? Number(occurrence.dueDate.slice(8)) : 10),
    ),
    C = occurrence ? billRepeatInfo(value, occurrence) : null,
    [value16, se] = useState(C?.kind ?? `once`),
    [ce, le] = useState(String(C?.kind === `installments` ? C.total : 10)),
    [ue, de] = useState(String(C?.kind === `installments` ? C.current : 1)),
    fe =
      !!C &&
      (value16 !== C.kind ||
        (value16 === `installments` &&
          C.kind === `installments` &&
          (Number(ce) !== C.total || Number(ue) !== C.current))),
    [pe, me] = useState(null),
    he = parseMoney(value7),
    ge = useMemo(() => {
      if (value11 !== `both`) return null;
      if (value13 !== `fixed`)
        return {
          mode: value13,
        };
      let value17 = parseMoney(ee) ?? 0;
      return members[1]
        ? {
            mode: `fixed`,
            fixed: {
              [members[0]]: value17,
              [members[1]]: (he ?? 0) - value17,
            },
          }
        : null;
    }, [value11, value13, ee, he, members]),
    _e = useMemo(() => {
      if (he === null) return null;
      try {
        return computeShares(he, value11, ge, members, value3.incomes);
      } catch {
        return null;
      }
    }, [he, value11, ge, members, value3.incomes]),
    ve = value11 === `both` ? [...members] : [value11],
    ye = Object.fromEntries(ve.map((item) => [item, ie[item] ?? `salary`])),
    be = useMemo(() => {
      if (!_e) return [];
      let value17 = occurrence
        ? value3.data.bills.find((item) => item.id === occurrence.id)
        : undefined;
      return ve.map((item) => {
        let breakdown = personBreakdown(value3.data, item, value17),
          outra = ye[item] === `salary` ? `freelance` : `salary`,
          value18 =
            breakdown[ye[item]].incomes === 0 && breakdown[outra].incomes > 0
              ? outra
              : ye[item],
          value19 = breakdown[value18].left;
        return {
          uid: item,
          src: value18,
          before: value19,
          after: value19 - (_e[item] ?? 0),
        };
      });
    }, [_e, ve, ye, value3.data, occurrence]),
    xe = state.categories.filter(
      (item) =>
        !item.archived && !item.deletedAt && item.id !== `cat-dia-a-dia` && item.id !== `cat-cartao`,
    );
  function Se() {
    let value17 = Number(ae);
    if (!value5.trim()) return me(`Dê um nome para a conta`);
    if (he === null) return me(`Digite um valor válido, como 350,00`);
    if (!value9) return me(`Escolha uma categoria`);
    if (!Number.isInteger(value17) || value17 < 1 || value17 > 31)
      return me(`Vencimento entre 1 e 31`);
    if (value11 === `both` && value13 === `fixed`) {
      let value20 = parseMoney(ee);
      if (value20 === null || value20 > he)
        return me(
          `O valor de ${value2(members[0])} tem que ser entre R$ 0,01 e o total`,
        );
    }
    try {
      computeShares(he, value11, ge, members, value3.incomes);
    } catch (value20) {
      return me(
        value20 instanceof SplitError ? value20.message : `Divisão inválida`,
      );
    }
    let value18 = Number(ce),
      value19 = Number(ue);
    if (
      value16 === `installments` &&
      (!Number.isInteger(value18) ||
        !Number.isInteger(value19) ||
        value18 < 2 ||
        value19 < 1 ||
        value19 > value18)
    )
      return me(`Parcelas inválidas`);
    if (value4) {
      let value20 =
        value16 === `installments`
          ? {
              kind: `installments`,
              total: value18,
              current: value19,
            }
          : {
              kind: value16,
            };
      saveBillChanges(
        value,
        occurrence,
        {
          name: value5.trim(),
          categoryId: value9,
          payer: value11,
          split: ge,
          sources: ye,
          amountCents: he,
          dueDay: value17,
          viaCard: viaCard || null,
        },
        // mudar a repetição muda a série: vale para este mês e os próximos
        ne ? (fe ? `future` : re) : `this`,
        value20,
      );
    } else
      create(`bills`, {
        name: value5.trim(),
        categoryId: value9,
        viaCard: viaCard || null,
        payer: value11,
        split: ge,
        sources: ye,
        amountCents: he,
        dueDay: value17,
        recurring: value16 === `recurring`,
        installments:
          value16 === `installments`
            ? {
                total: value18,
                start: value19,
              }
            : null,
        startMonth: month,
        endMonth: null,
      });
    onClose();
  }
  return (
    <Modal
      title={
        value4
          ? `Editar · ${monthLabel(month)}`
          : `Nova conta · ${monthLabel(month)}`
      }
      onClose={onClose}
    >
      <Field label="Nome">
        <input
          className="field"
          placeholder="Aluguel"
          value={value5}
          onChange={(event) => value6(event.target.value)}
          autoFocus
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Valor" error={pe}>
          <input
            className="field num"
            inputMode="decimal"
            placeholder="0,00"
            value={value7}
            onChange={(event) => {
              value8(event.target.value);
              return me(null);
            }}
          />
        </Field>
        <Field label="Vence dia">
          <input
            className="field num"
            inputMode="numeric"
            value={ae}
            onChange={(event) => oe(event.target.value)}
          />
        </Field>
      </div>
      <Field label="Categoria">
        <select
          className="field"
          value={value9}
          onChange={(event) => value10(event.target.value)}
        >
          <option value="">Escolha…</option>
          {GROUP_ORDER.filter((item) => item !== `daily`).map((item) => (
            <optgroup key={item} label={GROUP_LABELS[item]}>
              {xe
                .filter((item2) => (item2.group ?? `essential`) === item)
                .map((item2) => (
                  <option key={item2.id} value={item2.id}>
                    {item2.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <div
        className={`mb-3 ${members.length === 1 && cartoes.length === 0 ? `hidden` : ``}`}
      >
        <span className="label block mb-1">Quem paga</span>
        <SegmentedControl
          label="Quem paga"
          value={viaCard ? `card:${viaCard}` : value11}
          onChange={(v) => {
            if (v.startsWith(`card:`)) {
              const c = cartoes.find((x) => `card:${x.id}` === v);
              setViaCard(c.id);
              value12(
                c.owner === `both` && members.length < 2 ? members[0] : c.owner,
              );
            } else {
              setViaCard(``);
              value12(v);
            }
          }}
          options={[
            ...members.map((item) => ({
              value: item,
              label: value2(item),
            })),
            ...(members.length > 1
              ? [
                  {
                    value: `both`,
                    label: `Os dois`,
                  },
                ]
              : []),
            ...cartoes.map((c) => ({
              value: `card:${c.id}`,
              label: (
                <span className="inline-flex items-center justify-center gap-1">
                  <CreditCardIcon size={12} className="shrink-0" />
                  <span className="truncate">{c.name}</span>
                </span>
              ),
            })),
          ]}
        />
        {viaCard && (
          <p className="text-xs text-ink/60 mt-1.5">
            Paga no cartão {cartoes.find((c) => c.id === viaCard)?.name}: a
            conta entra na fatura dele e não é cobrada à parte.
            {members.length > 1 &&
              ` A divisão segue o dono do cartão (${value2(value11)}).`}
          </p>
        )}
      </div>
      <div className="mb-3">
        <span className="label block mb-1">Paga com</span>
        {ve.map((item) => (
          <div key={item} className="flex items-center gap-2 mb-1">
            {members.length > 1 && (
              <span className="w-16 shrink-0">
                <MemberTag uid={item} />
              </span>
            )}
            <div className="flex-1">
              <SegmentedControl
                label={`Centro de custo de ${value2(item)}`}
                value={ye[item]}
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
      {value11 === `both` && (
        <div className="mb-3">
          <span className="label block mb-1">Divisão</span>
          <SegmentedControl
            label="Divisão"
            value={value13}
            onChange={value14}
            options={[
              {
                value: `equal`,
                label: `Meio a meio`,
              },
              {
                value: `income`,
                label: `Proporcional`,
              },
              {
                value: `fixed`,
                label: `Valores fixos`,
              },
            ]}
          />

          {value13 === `fixed` && (
            <div className="grid grid-cols-2 gap-3 mt-2">
              <Field label={`${value2(members[0])} paga`}>
                <input
                  className="field num"
                  inputMode="decimal"
                  value={ee}
                  onChange={(event) => te(event.target.value)}
                />
              </Field>
              <Field label={`${value2(members[1])} paga`}>
                <input
                  className="field num"
                  readOnly
                  value={
                    he === null
                      ? ``
                      : formatMoney(Math.max(0, he - (parseMoney(ee) ?? 0)))
                  }
                />
              </Field>
            </div>
          )}
        </div>
      )}
      <div className="mb-3">
        <span className="label block mb-1">Frequência</span>
        <SegmentedControl
          label="Frequência"
          value={value16}
          onChange={se}
          options={[
            {
              value: `once`,
              label: `Avulsa`,
            },
            {
              value: `recurring`,
              label: `Fixa`,
            },
            {
              value: `installments`,
              label: `Parcelada`,
            },
          ]}
        />

        {value16 === `installments` && (
          <div className="grid grid-cols-2 gap-3 mt-2">
            <Field label="Quantas vezes">
              <input
                className="field num"
                inputMode="numeric"
                value={ce}
                onChange={(event) => le(event.target.value)}
              />
            </Field>
            <Field
              label={
                value4 ? `Parcela de ${monthLabel(month)}` : `Começa na parcela`
              }
            >
              <input
                className="field num"
                inputMode="numeric"
                value={ue}
                onChange={(event) => de(event.target.value)}
              />
            </Field>
          </div>
        )}
        {value4 && fe && (
          <p className="text-xs font-bold mt-2">
            {`Muda a frequência de `}
            {monthLabel(month)}
            {` em diante. Os meses anteriores não mudam.`}
          </p>
        )}
      </div>
      {value4 && ne && fe && (
        <p className="text-xs mb-3">
          Mudar a repetição vale para {monthLabel(month)} e os meses
          seguintes. Meses anteriores não mudam.
        </p>
      )}
      {value4 && ne && !fe && (
        <div className="mb-3">
          <span className="label block mb-1">Aplicar a</span>
          <SegmentedControl
            label="Aplicar a"
            value={re}
            onChange={value15}
            options={[
              {
                value: `this`,
                label: `Só este mês`,
              },
              {
                value: `future`,
                label: `Este e os próximos`,
              },
            ]}
          />

          <p className="text-xs mt-1">
            {re === `this`
              ? `Muda só ${monthLabel(month)}.`
              : `Muda ${monthLabel(month)} e os meses seguintes que ainda não foram pagos. Meses anteriores não mudam.`}
          </p>
        </div>
      )}
      {value4 && !ne && (
        <p className="text-xs mb-3">
          {`Conta avulsa: só existe em `}
          {monthLabel(month)}.
        </p>
      )}
      {be.length > 0 && (
        <div className="box p-3 mb-3" aria-live="polite">
          <p className="label mb-2">Quanto sobra do centro de custo</p>
          {be.map((member) => (
            <div
              key={member.uid}
              className={`flex justify-between gap-2 text-sm py-0.5 ${member.after < 0 ? `danger px-1` : ``}`}
            >
              <span>
                {member.src === `salary` ? `Salário` : `Freela`}
                {` de `}
                {value2(member.uid)}
              </span>
              <span>
                <Money cents={member.before} />
                {` → `}
                <Money cents={member.after} />
              </span>
            </div>
          ))}
          {be.some((item) => item.after < 0) && (
            <p className="text-xs font-bold mt-1">
              ! Não cobre a conta neste mês. Você ainda pode salvar.
            </p>
          )}
        </div>
      )}
      {_e && (
        <LeftoverForecast
          rows={value3.preview(_e, occurrence?.shares)}
          monthName={monthLabel(month)}
        />
      )}
      {he !== null && value9 && (
        <LimitWarning
          month={month}
          categoryId={value9}
          addCents={he - (occurrence?.amountCents ?? 0)}
        />
      )}
      {_e && value16 !== `once` && !value4 && (
        <p className="text-xs mb-3">
          Nos próximos meses: o impacto aparece quando as entradas do mês forem
          lançadas.
        </p>
      )}
      <button className="btn btn-ink w-full" onClick={Se}>
        {value4 ? `Salvar alteração` : `Salvar conta`}
      </button>
    </Modal>
  );
}
export function ReminderDialog({ occ, onClose }) {
  let { state } = useStore(),
    item = state.bills.find((item2) => item2.id === occ.billId),
    value =
      occ.installmentNumber && occ.installmentTotal
        ? occ.installmentTotal - occ.installmentNumber + 1
        : item?.recurring
          ? `forever`
          : null,
    details = {
      title: `Vence: ${occ.name}`,
      details: `${formatMoney(occ.amountCents)} · Casal Finanças${occ.installmentNumber ? ` · parcela ${occ.installmentNumber}/${occ.installmentTotal}` : ``}`,
      day: occ.dueDate,
      repeat: value,
    };
  function value2() {
    let value3 = URL.createObjectURL(
        new Blob([buildIcs(details, occ.id)], {
          type: `text/calendar`,
        }),
      ),
      value4 = document.createElement(`a`);
    value4.href = value3;
    value4.download = `lembrete-${occ.name.toLowerCase().replace(/[^a-z0-9]+/g, `-`)}.ics`;
    value4.click();
    setTimeout(() => URL.revokeObjectURL(value3), 1e3);
  }
  return (
    <Modal title={`Lembrete · ${occ.name}`} onClose={onClose}>
      <p className="text-sm mb-3">
        Coloca o vencimento ({occ.dueDate.slice(8)}/{occ.dueDate.slice(5, 7)})
        na agenda do seu celular
        {value === `forever`
          ? `, repetindo todo mês`
          : typeof value == `number`
            ? `, nas ${value} parcelas que faltam`
            : ``}
        .
      </p>
      <a
        className="btn btn-ink w-full flex items-center justify-center gap-2 mb-2"
        href={googleCalendarLink(details)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <CalendarPlusIcon size={16} strokeWidth={2.5} />
        {` Google Agenda`}
      </a>
      <button
        className="btn w-full flex items-center justify-center gap-2"
        onClick={value2}
      >
        <DownloadIcon size={16} strokeWidth={2.5} />
        {` iPhone / outra agenda (.ics)`}
      </button>
    </Modal>
  );
}
export function PayBillDialog({ occ, onClose }) {
  let { state, update, receipts } = useStore(),
    value = useReceiptPicker();
  function value2() {
    let value3 = value.receipt
      ? receipts.put(occ.id, value.receipt)
      : (occ.receiptId ?? null);
    update(
      `billOccurrences`,
      occ.id,
      {
        status: `paid`,
        paidAt: new Date().toISOString(),
        paidBy: state.me,
        receiptId: value3,
      },
      `paid`,
    );
    onClose();
  }
  return (
    <Modal title={`Pagar ${occ.name}`} onClose={onClose}>
      <p className="text-sm mb-3">
        <Money cents={occ.amountCents} />
        {` · vence `}
        {occ.dueDate.slice(8)}/{occ.dueDate.slice(5, 7)}
      </p>
      <p className="label mb-1">Comprovante (opcional)</p>
      {value.receipt ? (
        <ReceiptPreview r={value.receipt} />
      ) : (
        <ReceiptPicker onPick={value.pick} label="Escolher arquivo" />
      )}
      {value.receipt && (
        <button
          className="text-xs underline mt-1"
          onClick={() => value.setReceipt(null)}
        >
          Tirar comprovante
        </button>
      )}
      {value.busy && <p className="text-sm mt-2">Preparando…</p>}
      {value.error && (
        <p className="danger p-2 text-sm font-bold mt-2">
          {`! `}
          {value.error}
        </p>
      )}
      <button
        className="btn btn-ink w-full mt-4"
        disabled={value.busy}
        onClick={value2}
      >
        ✓ Marcar como paga
      </button>
    </Modal>
  );
}
export function BillReceipt({ occ }) {
  let { update, receipts } = useStore(),
    [selectedItem, selectedItem2] = useState(null),
    [isOpen, isOpen2] = useState(false),
    value = useReceiptPicker();
  useEffect(() => {
    if (!value.receipt) return;
    let value4 = receipts.put(occ.id, value.receipt);
    if (occ.receiptId) {
      receipts.remove(occ.receiptId);
    }
    update(`billOccurrences`, occ.id, {
      receiptId: value4,
    });
    selectedItem2(value.receipt);
    value.setReceipt(null);
  }, [value.receipt]);
  async function value2() {
    if (occ.receiptId) {
      isOpen2(true);
      selectedItem2(await receipts.get(occ.receiptId));
      isOpen2(false);
    }
  }
  function value3() {
    if (occ.receiptId && confirm(`Tirar o comprovante desta conta?`)) {
      receipts.remove(occ.receiptId);
      update(`billOccurrences`, occ.id, {
        receiptId: null,
      });
      selectedItem2(null);
    }
  }
  return (
    <div className="border-t border-line pt-2 mt-2">
      <p className="label mb-1">Comprovante</p>
      {occ.receiptId ? (
        <>
          {selectedItem ? (
            <>
              <ReceiptPreview r={selectedItem} />
              {receiptSafe(selectedItem) && (
              <a
                className="btn btn-sm inline-flex items-center gap-1 mt-2"
                href={selectedItem.dataUrl}
                download={`comprovante-${occ.name}.${selectedItem.mime === `application/pdf` ? `pdf` : `jpg`}`}
              >
                <DownloadIcon size={14} strokeWidth={2.5} />
                {` Baixar`}
              </a>
              )}
            </>
          ) : (
            <button
              className="btn btn-sm flex items-center gap-1"
              onClick={value2}
              disabled={isOpen}
            >
              <PaperclipIcon size={14} strokeWidth={2.5} />
              {` `}
              {isOpen ? `Abrindo…` : `Ver comprovante`}
            </button>
          )}
          <div className="flex flex-wrap gap-2 mt-2 items-center">
            <ReceiptPicker onPick={value.pick} label="Trocar" />
            <button
              className="btn btn-sm flex items-center gap-1"
              onClick={value3}
            >
              <TrashIcon size={14} strokeWidth={2.5} />
              {` Tirar`}
            </button>
          </div>
        </>
      ) : (
        <ReceiptPicker onPick={value.pick} label="Anexar arquivo" />
      )}
      {value.busy && <p className="text-sm mt-2">Preparando…</p>}
      {value.error && (
        <p className="danger p-2 text-sm font-bold mt-2">
          {`! `}
          {value.error}
        </p>
      )}
    </div>
  );
}
function StatTile({
  icon: Icon,
  label,
  value,
  extra,
  tone = `navy`,
  highlight,
  children,
}) {
  const tones = {
    navy: `bg-[var(--sky)] text-[var(--navy-2)]`,
    ok: `bg-[var(--ok-bg)] text-[var(--ok-fg)]`,
    warn: `bg-amber-100 text-amber-700`,
    danger: `bg-[var(--danger-bg)] text-[var(--danger-fg)]`,
  };
  return (
    <div
      className={`box-strong p-4 flex items-center gap-3 min-w-0 ${highlight ? `!bg-[var(--navy)] text-white` : ``}`}
    >
      <span
        className={`size-11 shrink-0 rounded-2xl grid place-items-center ${highlight ? `bg-white/15` : tones[tone]}`}
      >
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span
          className={`block text-xs font-semibold ${highlight ? `text-white/70` : `text-ink/55`}`}
        >
          {label}
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="num text-xl">{value}</span>
          {extra && (
            <span
              className={`text-xs ${highlight ? `text-white/60` : `text-ink/50`}`}
            >
              {extra}
            </span>
          )}
        </span>
        {children}
      </span>
    </div>
  );
}

const STATUS_TABS = [
  { key: `all`, label: `Todas` },
  { key: `paid`, label: `Pagas` },
  { key: `due`, label: `A vencer` },
  { key: `late`, label: `Atrasadas` },
];

export function BillsPage() {
  const navigate = useNavigate();
  const { month } = useMonth();
  const store = useStore();
  const { state, members, update } = store;
  const monthData = useMonthData(month);
  const memberName = useMemberName();
  const todayIso = today();

  const [deleting, setDeleting] = useState(null);
  const [reminderFor, setReminderFor] = useState(null);
  const [paying, setPaying] = useState(null);
  const [editing, setEditing] = useState(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [detailsId, setDetailsId] = useState(null);
  const [tab, setTab] = useState(() => {
    const f = new URLSearchParams(location.search).get(`filtro`);
    return STATUS_TABS.some((t) => t.key === f) ? f : `all`;
  });
  const [search, setSearch] = useState(``);
  const [categoryFilter, setCategoryFilter] = useState(``);
  const [payerFilter, setPayerFilter] = useState(``);

  const isLate = (occ) => occ.status === `pending` && occ.dueDate < todayIso;
  // conta paga no cartão: não tem status próprio, vai na fatura
  const statusOf = (occ) =>
    occ.viaCard
      ? `card`
      : occ.status === `paid`
        ? `paid`
        : isLate(occ)
          ? `late`
          : `due`;
  const cardName = (id) =>
    (state.cards ?? []).find((c) => c.id === id)?.name ?? `cartão`;
  const category = (id) => state.categories.find((c) => c.id === id);
  const categoryName = (id) => category(id)?.name ?? `—`;

  const occurrences = state.billOccurrences
    .filter((occ) => occ.month === month && !occ.deletedAt)
    .sort((x, y) => x.dueDate.localeCompare(y.dueDate));

  // contas pagas no cartão aparecem na lista, mas são cobradas na fatura
  const counts = {
    all: occurrences.filter((o) => !o.viaCard).length,
    paid: 0,
    due: 0,
    late: 0,
  };
  for (const occ of occurrences) if (!occ.viaCard) counts[statusOf(occ)]++;
  const pct = (n) =>
    counts.all ? `(${Math.round((n / counts.all) * 100)}%)` : ``;
  const paidCents = occurrences
    .filter((occ) => occ.status === `paid`)
    .reduce((sum, occ) => sum + occ.amountCents, 0);

  const norm = (text) =>
    text.normalize(`NFD`).replace(/[̀-ͯ]/g, ``).toLowerCase();
  const visible = occurrences.filter(
    (occ) =>
      (tab === `all` || statusOf(occ) === tab) &&
      (!categoryFilter || occ.categoryId === categoryFilter) &&
      (!payerFilter || occ.payer === payerFilter) &&
      (!search || norm(occ.name).includes(norm(search))),
  );
  const usedCategories = [...new Set(occurrences.map((occ) => occ.categoryId))]
    .map((id) => ({ id, name: categoryName(id) }))
    .sort((x, y) => x.name.localeCompare(y.name));

  // Total caixa do mês: entradas do casal − contas do mês
  const entradasMes = monthData.forecast.couple.incomes;
  const contasMes = monthData.forecast.couple.bills;
  const caixa = entradasMes - contasMes;

  const installmentLabel = (occ) =>
    occ.installmentNumber
      ? `${occ.installmentNumber}/${occ.installmentTotal}`
      : state.bills.find((bill) => bill.id === occ.billId)?.recurring
        ? `fixa`
        : `avulsa`;

  const sourcesLabel = (occ) => {
    if (!occ.sources) return null;
    const word = (src) => (src === `salary` ? `salário` : `freela`);
    const entries = Object.entries(occ.sources);
    return new Set(entries.map(([, src]) => src)).size === 1
      ? word(entries[0][1])
      : entries
          .map(
            ([uid, src]) =>
              `${state.household.memberNames[uid] ?? `?`}: ${word(src)}`,
          )
          .join(` · `);
  };

  const togglePaid = (occ) =>
    occ.status === `paid`
      ? update(`billOccurrences`, occ.id, {
          status: `pending`,
          paidAt: null,
          paidBy: null,
        })
      : setPaying(occ);

  const details = occurrences.find((occ) => occ.id === detailsId);
  const dueLabel = (occ) =>
    `${Number(occ.dueDate.slice(8))} ${monthLabel(occ.dueDate.slice(0, 7)).slice(0, 3).toLowerCase()}`;

  const statusButton = (occ) =>
    occ.viaCard ? (
      <span className="tag tag-dashed whitespace-nowrap" title="Entra na fatura do cartão">
        <CreditCardIcon size={11} className="inline -mt-0.5 mr-1" />
        No {cardName(occ.viaCard)}
      </span>
    ) : (
    <button
      onClick={() => togglePaid(occ)}
      className="max-md:py-2 max-md:-my-2"
      aria-label={
        occ.status === `paid`
          ? `Desmarcar ${occ.name} como paga`
          : `Marcar ${occ.name} como paga`
      }
    >
      <StatusTag status={occ.status} late={isLate(occ)} />
    </button>
    );
  const actionButtons = (occ) => (
    <span className="flex items-center gap-1.5 lg:gap-0.5">
      {[
        {
          icon: BellIcon,
          label: `Lembrete de ${occ.name}`,
          onClick: () => setReminderFor(occ),
        },
        // fatura do cartão é automática: muda pelas compras em Cartões
        ...(occ.cardId
          ? [
              {
                icon: CreditCardIcon,
                label: `Ver compras de ${occ.name}`,
                onClick: () => navigate(`/cartoes`),
              },
            ]
          : [
              {
                icon: PencilIcon,
                label: `Editar ${occ.name}`,
                onClick: () => setEditing(occ),
              },
              {
                icon: TrashIcon,
                label: `Excluir ${occ.name}`,
                onClick: () => setDeleting(occ),
              },
            ]),
      ].map(({ icon: Icon, label, onClick }) => (
        <button
          key={label}
          aria-label={label}
          onClick={onClick}
          className="size-9 lg:size-8 grid place-items-center rounded-xl text-ink/60 hover:text-ink hover:bg-white/80 transition-colors max-lg:border max-lg:border-line max-lg:bg-white/70"
        >
          <Icon size={16} strokeWidth={2} />
        </button>
      ))}
    </span>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-ink/50">Contas</p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Contas · {monthLabel(month)}
          </h1>
          <p className="text-sm text-ink/55">
            Gerencie e acompanhe todas as contas do mês.
          </p>
        </div>
        <div
          data-tour="contas-acoes"
          className="flex flex-wrap items-center gap-2 w-full md:w-auto"
        >
          <label className="glass rounded-full flex items-center gap-2 px-4 py-2.5 w-full md:w-64 shadow-[var(--shadow-sm)]">
            <SearchIcon size={16} className="text-ink/45 shrink-0" />
            <input
              value={search}
              onChange={(ev) => setSearch(ev.target.value)}
              placeholder="Buscar conta…"
              aria-label="Buscar conta"
              className="bg-transparent outline-none text-sm w-full min-w-0"
            />
          </label>
          <button
            className="btn flex-1 md:flex-none"
            onClick={() => setCopyOpen(true)}
          >
            <CopyIcon size={16} strokeWidth={2} /> Clonar mês
          </button>
          <button
            className="btn btn-ink flex-1 md:flex-none"
            onClick={() => setEditing(`new`)}
          >
            <PlusIcon size={16} strokeWidth={2.5} /> Nova conta
          </button>
        </div>
      </div>

      <section
        data-tour="contas-resumo"
        className="grid grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1.45fr] gap-3"
      >
        <StatTile
          icon={ReceiptIcon}
          label="Total de contas"
          value={counts.all}
        />
        <StatTile
          icon={CheckIcon}
          tone="ok"
          label="Pagas"
          value={counts.paid}
          extra={pct(counts.paid)}
        />
        <StatTile
          icon={ClockIcon}
          tone="warn"
          label="A vencer"
          value={counts.due}
          extra={pct(counts.due)}
        />
        <StatTile
          icon={XIcon}
          tone="danger"
          label="Atrasadas"
          value={counts.late}
          extra={pct(counts.late)}
        />
        <div className="col-span-2 lg:col-span-1">
          <StatTile
            icon={ScaleIcon}
            highlight
            label="Total caixa do mês"
            value={formatMoney(caixa)}
          >
            <span className="block text-xs md:text-[11px] text-white/65 mt-0.5">
              Entradas {formatMoney(entradasMes)} − Contas{" "}
              {formatMoney(contasMes)}
            </span>
          </StatTile>
        </div>
      </section>

      <section data-tour="contas-lista" className="box-strong p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div
            role="tablist"
            aria-label="Filtrar por situação"
            className="flex flex-wrap gap-2"
          >
            {STATUS_TABS.map((t) => (
              <button
                key={t.key}
                data-tour={`contas-aba-${t.key}`}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-full px-4 py-2.5 md:py-1.5 text-sm font-semibold flex items-center gap-2 transition-colors ${tab === t.key ? `selected` : `bg-white/60 border border-line text-ink/70 hover:text-ink`}`}
              >
                {t.label}
                <span
                  className={`text-xs md:text-[11px] rounded-full px-1.5 ${tab === t.key ? `bg-white/20` : `bg-[var(--sky)]`}`}
                >
                  {counts[t.key]}
                </span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
            <select
              className="field w-full md:!w-auto !rounded-full !py-1.5 !text-sm"
              value={categoryFilter}
              onChange={(ev) => setCategoryFilter(ev.target.value)}
              aria-label="Filtrar por categoria"
            >
              <option value="">Categoria</option>
              {usedCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              className="field w-full md:!w-auto !rounded-full !py-1.5 !text-sm"
              value={payerFilter}
              onChange={(ev) => setPayerFilter(ev.target.value)}
              aria-label="Filtrar por responsável"
            >
              <option value="">Responsável</option>
              {members.map((uid) => (
                <option key={uid} value={uid}>
                  {memberName(uid)}
                </option>
              ))}
              {members.length > 1 && <option value="both">Os dois</option>}
            </select>
          </div>
        </div>

        {/* celular: cartões */}
        <ul className="lg:hidden divide-y divide-line">
          {visible.map((occ) => (
            <li
              key={occ.id}
              className="py-3 cursor-pointer"
              onClick={abreSeNaoForBotao(() => setDetailsId(occ.id))}
            >
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <NomeClicavel
                    occ={occ}
                    onOpen={() => setDetailsId(occ.id)}
                  />
                  <Money cents={occ.amountCents} className="text-base font-bold" />
                </div>
                <p className="text-xs text-ink/55 mt-0.5">
                  {categoryName(occ.categoryId)} · vence {dueLabel(occ)} ·{" "}
                  {installmentLabel(occ)}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <span className="flex items-center gap-2">
                    <MemberTag uid={occ.payer} />
                    {statusButton(occ)}
                  </span>
                  {actionButtons(occ)}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* computador: tabela */}
        <div className="hidden lg:block relative overflow-x-auto -mx-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink/50 border-b border-line">
                <th className="font-semibold py-2.5 px-2">Nome</th>
                <th className="font-semibold py-2.5 px-2 hidden xl:table-cell">Categoria</th>
                <th className="font-semibold py-2.5 px-2">Responsável</th>
                <th className="font-semibold py-2.5 px-2 text-center hidden xl:table-cell">
                  Parcela
                </th>
                <th className="font-semibold py-2.5 px-2">Vencimento</th>
                <th className="font-semibold py-2.5 px-2 text-right">Valor</th>
                <th className="font-semibold py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((occ) => (
                <tr
                  key={occ.id}
                  className="border-b border-line last:border-b-0 hover:bg-white/70 transition-colors cursor-pointer"
                  onClick={abreSeNaoForBotao(() => setDetailsId(occ.id))}
                >
                  <td className="py-2 px-2 max-w-[16rem]">
                    <NomeClicavel
                      occ={occ}
                      onOpen={() => setDetailsId(occ.id)}
                    />
                  </td>
                  <td className="py-2 px-2 hidden xl:table-cell">
                    <span className="tag">{categoryName(occ.categoryId)}</span>
                  </td>
                  <td className="py-2 px-2">
                    <MemberTag uid={occ.payer} />
                    {occ.payer === `both` && occ.split && (
                      <span className="text-xs md:text-[11px] text-ink/55 ml-1">
                        {
                          { equal: `½`, income: `proporc.`, fixed: `fixos` }[
                            occ.split.mode
                          ]
                        }
                      </span>
                    )}
                    {sourcesLabel(occ) && (
                      <span className="block text-xs md:text-[11px] text-ink/50">
                        {sourcesLabel(occ)}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-center text-xs text-ink/70 hidden xl:table-cell">
                    {occ.installmentNumber
                      ? `${occ.installmentNumber}/${occ.installmentTotal}`
                      : `—`}
                  </td>
                  <td className="py-2 px-2 text-xs">{dueLabel(occ)}</td>
                  <td className="py-2 px-2 text-right">
                    <Money cents={occ.amountCents} />
                  </td>
                  <td className="py-2 px-2">{statusButton(occ)}</td>
                  <td className="py-2 px-2">{actionButtons(occ)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {visible.length === 0 && (
          <p className="text-sm text-ink/55 py-8 text-center">
            {occurrences.length === 0
              ? `Nenhuma conta em ${monthLabel(month)}. Crie uma ou clone o mês anterior.`
              : `Nenhuma conta com esses filtros.`}
          </p>
        )}

        <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2 font-bold mr-auto">
            <SigmaIcon size={16} /> Totais do mês
          </span>
          <span className="tag !text-sm !py-1 !px-3">
            Total: <Money cents={monthData.forecast.couple.bills} />
          </span>
          {members.map((uid) => (
            <span
              key={uid}
              className="tag !text-sm !py-1 !px-2 flex items-center gap-2"
            >
              <MemberTag uid={uid} />{" "}
              <Money cents={monthData.forecast.person[uid].bills} />
            </span>
          ))}
          <span className="tag tag-ok !text-sm !py-1 !px-3">
            Já pago: <Money cents={paidCents} />
          </span>
        </div>
      </section>

      {deleting && (
        <DeleteBillDialog
          occ={deleting}
          repeating={isRepeatingBill(store, deleting)}
          onConfirm={(scope) => {
            deleteBill(store, deleting, scope);
            setDeleting(null);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {paying && <PayBillDialog occ={paying} onClose={() => setPaying(null)} />}
      {reminderFor && (
        <ReminderDialog
          occ={reminderFor}
          onClose={() => setReminderFor(null)}
        />
      )}
      {editing && (
        <BillForm
          occurrence={editing === `new` ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {copyOpen && (
        <CopyMonthDialog from={month} onClose={() => setCopyOpen(false)} />
      )}
      {details && (
        <ItemDetails
          coll="billOccurrences"
          item={details}
          title={details.name}
          shareText={
            details.status === `paid`
              ? `✅ Paguei ${details.name} (${formatMoney(details.amountCents)})${details.receiptId ? ` — comprovante no app Casal Finanças` : ``}.`
              : `⏰ Lembrete: ${details.name} vence ${details.dueDate.slice(8)}/${details.dueDate.slice(5, 7)} (${formatMoney(details.amountCents)}).`
          }
          onClose={() => setDetailsId(null)}
          onEdit={() => {
            setEditing(details);
            setDetailsId(null);
          }}
          onDelete={() => {
            setDeleting(details);
            setDetailsId(null);
          }}
        >
          <DetailRow k="Categoria" v={categoryName(details.categoryId)} />
          <DetailRow k="Quem paga" v={<MemberTag uid={details.payer} />} />
          {details.installmentNumber && (
            <DetailRow
              k="Parcela"
              v={`${details.installmentNumber} de ${details.installmentTotal}`}
            />
          )}
          <DetailRow k="Valor" v={<Money cents={details.amountCents} />} />
          <DetailRow
            k="Vence"
            v={`${details.dueDate.slice(8)}/${details.dueDate.slice(5, 7)}`}
          />
          <DetailRow
            k="Status"
            v={<StatusTag status={details.status} late={isLate(details)} />}
          />
          <BillReceipt occ={details} />
        </ItemDetails>
      )}
    </div>
  );
}
export function DeleteBillDialog({ occ, repeating, onConfirm, onClose }) {
  let [value, value2] = useState(`this`);
  return (
    <Modal title={`Excluir ${occ.name}`} onClose={onClose}>
      {repeating ? (
        <>
          <SegmentedControl
            label="O que excluir"
            value={value}
            onChange={value2}
            options={[
              {
                value: `this`,
                label: `Só este mês`,
              },
              {
                value: `future`,
                label: `Este e os próximos`,
              },
            ]}
          />

          <p className="text-sm mt-2 mb-4">
            {value === `this`
              ? `Remove só a conta de ${monthLabel(occ.month)}. Os outros meses continuam.`
              : `Remove ${monthLabel(occ.month)} e encerra a conta: ela não aparece mais nos próximos meses. Meses anteriores não mudam.`}
          </p>
        </>
      ) : (
        <p className="text-sm mb-4">
          {`Conta avulsa de `}
          {monthLabel(occ.month)}.
        </p>
      )}
      <p className="text-xs mb-4">
        Vai para a lixeira: dá para restaurar por 30 dias.
      </p>
      <button
        className="btn btn-ink w-full"
        onClick={() => onConfirm(repeating ? value : `this`)}
      >
        Excluir
      </button>
    </Modal>
  );
}
