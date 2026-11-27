import { Upload as UploadIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Modal, Money, SegmentedControl } from "../components/ui";
import { DAILY_CATEGORY_ID } from "../lib/categorias";
import { monthOf } from "../lib/datas";
import { parseBankAmount } from "../lib/dinheiro";
import { useMemberName, useStore } from "../store/store";
export function parseBankDate(item) {
  let value = item.trim(),
    value2 = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/);
  return value2
    ? `${value2[3].length === 2 ? `20${value2[3]}` : value2[3]}-${value2[2].padStart(2, `0`)}-${value2[1].padStart(2, `0`)}`
    : ((value2 = value.match(/^(\d{4})-?(\d{2})-?(\d{2})/)),
      value2 ? `${value2[1]}-${value2[2]}-${value2[3]}` : null);
}
export function parseCsvLine(item, item2) {
  let items = [],
    value = ``,
    value2 = false;
  for (let value3 = 0; value3 < item.length; value3++) {
    let value4 = item[value3];
    if (value4 === `"`) {
      if (value2 && item[value3 + 1] === `"`) {
        value += `"`;
        value3++;
      } else {
        value2 = !value2;
      }
    } else {
      if (value4 === item2 && !value2) {
        items.push(value);
        value = ``;
      } else {
        value += value4;
      }
    }
  }
  items.push(value);
  return items.map((item3) => item3.trim());
}
export const normalizeText = (item) =>
  item.normalize(`NFD`).replace(/[̀-ͯ]/g, ``).toLowerCase();
export function parseCsv(item) {
  let items = item
    .replace(/^﻿/, ``)
    .split(/\r?\n/)
    .filter((item2) => item2.trim());
  if (items.length < 2) return [];
  let value =
      (items[0].match(/;/g)?.length ?? 0) >= (items[0].match(/,/g)?.length ?? 0)
        ? `;`
        : `,`,
    items2 = parseCsvLine(items[0], value).map(normalizeText),
    value2 = (...item2) =>
      items2.findIndex((item3) => item2.some((item4) => item3.includes(item4))),
    value3 = value2(`data`, `date`),
    value4 = value2(
      `descri`,
      `historico`,
      `lancamento`,
      `estabelecimento`,
      `memo`,
      `title`,
      `titulo`,
    ),
    value5 = value2(`valor`, `amount`, `quantia`),
    value6 = value2(`debito`, `saida`),
    value7 = value2(`credito`, `entrada`);
  if (value3 < 0 || (value5 < 0 && value6 < 0)) return [];
  let items3 = [];
  for (let value8 of items.slice(1)) {
    let value9 = parseCsvLine(value8, value),
      value10 = parseBankDate(value9[value3] ?? ``);
    if (!value10) continue;
    let value11;
    if (value5 >= 0) value11 = parseBankAmount(value9[value5] ?? ``);
    else {
      let value12 = parseBankAmount(value9[value6] ?? ``) ?? 0,
        value13 =
          value7 >= 0 ? (parseBankAmount(value9[value7] ?? ``) ?? 0) : 0;
      value11 = value13 ? Math.abs(value13) : -Math.abs(value12);
    }
    if (value11) {
      items3.push({
        date: value10,
        description:
          (value9[value4] ?? ``).replace(/\s+/g, ` `) || `Sem descrição`,
        amountCents: Math.abs(value11),
        credit: value11 > 0,
      });
    }
  }
  return items3;
}
export function parseOfx(bill) {
  let value = (item, item2) =>
      item.match(RegExp(`<${item2}>([^<\\r\\n]*)`, `i`))?.[1]?.trim() ?? ``,
    items = [];
  for (let value2 of bill.split(/<STMTTRN>/i).slice(1)) {
    let value3 = parseBankDate(value(value2, `DTPOSTED`)),
      value4 = parseBankAmount(value(value2, `TRNAMT`));
    if (!value3 || !value4) continue;
    let value5 = (
      value(value2, `MEMO`) ||
      value(value2, `NAME`) ||
      `Sem descrição`
    ).replace(/\s+/g, ` `);
    items.push({
      date: value3,
      description: value5,
      amountCents: Math.abs(value4),
      credit: value4 > 0,
    });
  }
  return items;
}
export function parseStatement(item, item2) {
  return /\.ofx$/i.test(item) || /<OFX>/i.test(item2)
    ? parseOfx(item2)
    : parseCsv(item2);
}
export function isDuplicate(date, item) {
  return item.some(
    (item2) =>
      !item2.deletedAt &&
      item2.date === date.date &&
      item2.amountCents === date.amountCents &&
      normalizeText(item2.description) === normalizeText(date.description),
  );
}
export function ImportStatementDialog({ onClose }) {
  let { state, members, create, logEvent } = useStore(),
    value = useMemberName(),
    [selectedItem, selectedItem2] = useState(null),
    [selectedItem3, selectedItem4] = useState(null),
    [value2, value3] = useState(state.me);
  async function value4(item) {
    selectedItem4(null);
    let value7 = await item.text(),
      value8 = parseStatement(item.name, value7);
    if (value8.length === 0)
      return selectedItem4(
        `Não encontrei lançamentos nesse arquivo. Use o extrato em CSV ou OFX exportado pelo app do banco.`,
      );
    selectedItem2(
      value8.map((row) => {
        let value9 = row.credit
          ? state.incomes.some(
              (item2) =>
                !item2.deletedAt &&
                item2.date === row.date &&
                item2.amountCents === row.amountCents,
            )
          : isDuplicate(row, state.expenses);
        return {
          ...row,
          dup: value9,
          take: !value9 && !row.credit,
        };
      }),
    );
  }
  let result = useMemo(
      () => (selectedItem ?? []).filter((row) => row.take),
      [selectedItem],
    ),
    value5 = (item) =>
      selectedItem2((item2) =>
        item2.map((row, item3) =>
          item3 === item
            ? {
                ...row,
                take: !row.take,
              }
            : row,
        ),
      );
  function value6() {
    for (let date of result) {
      let value7 = monthOf(date.date);
      if (date.credit) {
        create(`incomes`, {
          month: value7,
          uid: value2,
          kind: `freelance`,
          description: date.description.slice(0, 120),
          amountCents: date.amountCents,
          date: date.date,
        });
      } else {
        create(`expenses`, {
          amountCents: date.amountCents,
          description: date.description.slice(0, 120),
          categoryId: DAILY_CATEGORY_ID,
          spentBy: value2,
          kind: `personal`,
          shares: {
            [value2]: date.amountCents,
          },
          sources: {
            [value2]: `salary`,
          },
          date: date.date,
          month: value7,
          fundedByGoal: null,
        });
      }
    }
    logEvent(`extrato de ${value(value2)}`, `import`, {
      gastos: result.filter((row) => !row.credit).length,
      entradas: result.filter((row) => row.credit).length,
    });
    onClose();
  }
  return (
    <Modal title="Importar extrato" onClose={onClose}>
      {!selectedItem && (
        <>
          <p className="text-sm mb-3">
            {`No app do seu banco, exporte o extrato em `}
            <b>CSV</b>
            {` ou `}
            <b>OFX</b>
            {` e escolha o arquivo aqui. Você revisa tudo antes de importar.`}
          </p>
          <label className="btn btn-ink w-full flex items-center justify-center gap-2 cursor-pointer">
            <UploadIcon size={16} strokeWidth={2.5} />
            {` Escolher arquivo`}
            <input
              type="file"
              accept=".csv,.ofx,.txt,text/csv"
              className="sr-only"
              onChange={(event) =>
                event.target.files?.[0] && value4(event.target.files[0])
              }
            />
          </label>
          {selectedItem3 && (
            <p className="danger p-2 text-sm font-bold mt-3">
              {`! `}
              {selectedItem3}
            </p>
          )}
        </>
      )}
      {selectedItem && (
        <>
          {members.length > 1 && (
            <div className="mb-3">
              <span className="label block mb-1">Extrato de</span>
              <SegmentedControl
                label="Extrato de"
                value={value2}
                onChange={value3}
                options={members.map((item) => ({
                  value: item,
                  label: value(item),
                }))}
              />
            </div>
          )}
          <p className="text-xs mb-2">
            {`Saídas viram `}
            <b>gastos do dia a dia</b>
            {` (pessoais). Entradas vêm desmarcadas; se marcar, viram `}
            <b>freela</b>. Repetidos (já lançados) vêm desmarcados.
          </p>
          <div className="box max-h-[50vh] overflow-y-auto mb-3">
            {selectedItem.map((row, item) => (
              <label
                key={item}
                className={`flex items-center gap-2 p-2 border-b border-line last:border-b-0 text-sm ${row.take ? `` : `opacity-60`}`}
              >
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-ink shrink-0"
                  checked={row.take}
                  onChange={() => value5(item)}
                />

                <span className="flex-1 min-w-0">
                  <span className="block truncate">{row.description}</span>
                  <span className="num text-xs font-normal">
                    {row.date.slice(8)}/{row.date.slice(5, 7)}
                    {` · `}
                    {row.credit ? `entrada` : `saída`}
                    {row.dup ? ` · já lançado` : ``}
                  </span>
                </span>
                <Money
                  cents={row.credit ? row.amountCents : -row.amountCents}
                />
              </label>
            ))}
          </div>
          <button
            className="btn btn-ink w-full"
            disabled={result.length === 0}
            onClick={value6}
          >
            {`Importar `}
            {result.length}
            {` `}
            {result.length === 1 ? `lançamento` : `lançamentos`}
          </button>
        </>
      )}
    </Modal>
  );
}
