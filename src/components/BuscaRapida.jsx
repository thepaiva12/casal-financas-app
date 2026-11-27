import { Search as SearchIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { monthLabel } from "../lib/datas";
import { formatMoney } from "../lib/dinheiro";
import { useMonth } from "../store/mes";
import { useStore } from "../store/store";
export const normalizeSearch = (item) =>
  item.normalize(`NFD`).replace(/[̀-ͯ]/g, ``).toLowerCase();
export function QuickSearch({ pages, onNewExpense }) {
  let [isOpen, isOpen2] = useState(false);
  useEffect(() => {
    let value = (item) => {
      if ((item.ctrlKey || item.metaKey) && item.key.toLowerCase() === `k`) {
        item.preventDefault();
        isOpen2((item2) => !item2);
      }
    };
    window.addEventListener(`keydown`, value);
    return () => window.removeEventListener(`keydown`, value);
  }, []);
  return (
    <>
      <button
        className="btn !py-2.5 !px-4 text-xs"
        aria-label="Buscar (Ctrl+K)"
        onClick={() => isOpen2(true)}
      >
        <SearchIcon size={16} strokeWidth={2.5} />
        <span className="hidden md:inline">CTRL+K</span>
      </button>
      {isOpen && (
        <QuickSearchDialog
          pages={pages}
          onNewExpense={onNewExpense}
          onClose={() => isOpen2(false)}
        />
      )}
    </>
  );
}
export function QuickSearchDialog({ pages, onNewExpense, onClose }) {
  let { state } = useStore(),
    { setMonth } = useMonth(),
    value = useNavigate(),
    [value2, value3] = useState(``),
    [value4, value5] = useState(0),
    value6 = useRef(null),
    result = useMemo(() => {
      let value8 = (item, item2) => () => {
          if (item2) {
            setMonth(item2);
          }
          value(item);
        },
        items = [
          {
            key: `new`,
            label: `Novo gasto`,
            hint: `ação`,
            go: onNewExpense,
          },
        ];
      for (let item of pages)
        items.push({
          key: `p${item.to}`,
          label: item.label,
          hint: `tela`,
          go: value8(item.to),
        });
      for (let item of state.billOccurrences.filter(
        (item2) => !item2.deletedAt,
      ))
        items.push({
          key: item.id,
          label: item.name,
          hint: `conta · ${monthLabel(item.month)} · ${formatMoney(item.amountCents)}`,
          go: value8(`/contas`, item.month),
        });
      for (let item of state.expenses.filter((item2) => !item2.deletedAt))
        items.push({
          key: item.id,
          label: item.description,
          hint: `gasto · ${item.date.slice(8)}/${item.date.slice(5, 7)} · ${formatMoney(item.amountCents)}`,
          go: value8(`/gastos`, item.month),
        });
      for (let item of state.incomes.filter((item2) => !item2.deletedAt))
        items.push({
          key: item.id,
          label: item.description,
          hint: `entrada · ${monthLabel(item.month)} · ${formatMoney(item.amountCents)}`,
          go: value8(`/entradas`, item.month),
        });
      for (let item of state.goals.filter((item2) => !item2.deletedAt))
        items.push({
          key: item.id,
          label: item.name,
          hint: `meta`,
          go: value8(`/metas`),
        });
      return items;
    }, [state, pages, value, setMonth, onNewExpense]),
    result2 = useMemo(() => {
      let value8 = normalizeSearch(value2.trim());
      return (
        value8
          ? result.filter(
              (item) =>
                normalizeSearch(item.label).includes(value8) ||
                normalizeSearch(item.hint).includes(value8),
            )
          : result.filter(
              (item) => item.hint === `tela` || item.hint === `ação`,
            )
      ).slice(0, 40);
    }, [result, value2]);
  function value7(item) {
    onClose();
    item.go();
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 backdrop-blur-sm p-3 pt-[10vh]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar"
        className="box-strong w-full max-w-lg"
        onClick={(item) => item.stopPropagation()}
      >
        <input
          className="field border-0 border-b text-lg"
          placeholder="Buscar conta, gasto, entrada, meta…"
          autoFocus
          value={value2}
          onChange={(event) => {
            value3(event.target.value);
            return value5(0);
          }}
          onKeyDown={(item) => {
            if (item.key === `Escape`) {
              onClose();
            }
            if (item.key === `ArrowDown`) {
              item.preventDefault();
              value5((item2) => Math.min(item2 + 1, result2.length - 1));
            }
            if (item.key === `ArrowUp`) {
              item.preventDefault();
              value5((item2) => Math.max(item2 - 1, 0));
            }
            if (item.key === `Enter` && result2[value4]) {
              value7(result2[value4]);
            }
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={
            result2[value4] ? `r-${result2[value4].key}` : undefined
          }
        />

        <ul
          id="search-results"
          role="listbox"
          ref={value6}
          className="max-h-[60vh] overflow-y-auto"
        >
          {result2.map((item, item2) => (
            <li
              key={item.key}
              id={`r-${item.key}`}
              role="option"
              aria-selected={item2 === value4}
              className={`p-2 border-b border-line last:border-b-0 cursor-pointer ${item2 === value4 ? `selected` : ``}`}
              onMouseEnter={() => value5(item2)}
              onClick={() => value7(item)}
            >
              <span className="block font-bold text-sm">{item.label}</span>
              <span className="text-xs">{item.hint}</span>
            </li>
          ))}
          {result2.length === 0 && (
            <li className="p-3 text-sm">Nada encontrado.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
