import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, X as XIcon } from "lucide-react";
import { useEffect } from "react";
import { percentChange } from "../lib/calculos";
import { addMonths, monthLabel } from "../lib/datas";
import { formatMoney } from "../lib/dinheiro";
import { useMonth } from "../store/mes";
import { useMemberName, useStore } from "../store/store";
export function MonthPicker() {
  let { month, setMonth } = useMonth();
  return (
    <div className="glass rounded-full shadow-[var(--shadow-sm)] flex items-center gap-1 num text-sm p-1">
      <button
        className="btn !p-0 size-9 !shadow-none"
        aria-label="Mês anterior"
        onClick={() => setMonth(addMonths(month, -1))}
      >
        ‹
      </button>
      <span className="px-1 sm:px-2 min-w-[5.5rem] sm:min-w-[7.5rem] flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold">
        <CalendarIcon size={15} strokeWidth={2} className="hidden min-[360px]:block shrink-0" />
        {monthLabel(month)}
      </span>
      <button
        className="btn !p-0 size-9 !shadow-none"
        aria-label="Próximo mês"
        onClick={() => setMonth(addMonths(month, 1))}
      >
        ›
      </button>
    </div>
  );
}
export function Money({ cents, className = `` }) {
  let value = cents < 0,
    value2 = formatMoney(Math.abs(cents)).replace(/\s/g, `\xA0`);
  return (
    <span className={`num whitespace-nowrap ${className}`}>
      {value ? `−${value2}` : value2}
    </span>
  );
}
export function MemberTag({ uid }) {
  let { members } = useStore(),
    nome = useMemberName(),
    value = nome(uid);
  if (uid === `both`) {
    // "Os dois": bolinhas com a inicial e a cor de cada pessoa + os nomes
    const [a, b] = members,
      inicial = (u) => (nome(u) || `?`).trim().charAt(0).toUpperCase();
    return (
      <span className="tag tag-both" title="Os dois">
        <span className="tag-both-dots" aria-hidden="true">
          <span className="fill-a">{inicial(a)}</span>
          {b && <span className="fill-b">{inicial(b)}</span>}
        </span>
        <span>{b ? `${nome(a)} + ${nome(b)}` : nome(a)}</span>
      </span>
    );
  }
  return (
    <span className={`tag ${uid === members[0] ? `tag-a` : `tag-b`}`}>
      {value}
    </span>
  );
}
export function StatusTag({ status, late }) {
  return status === `paid` ? (
    <span className="tag tag-ok">✓ Paga</span>
  ) : late ? (
    <span className="tag tag-danger">! Atrasada</span>
  ) : (
    <span className="tag tag-dashed">A pagar</span>
  );
}
export function ProgressBar({ value, max, label }) {
  let value2 = max > 0 ? Math.round((value / max) * 100) : value > 0 ? 101 : 0;
  return (
    <div
      className={`bar ${value2 > 100 ? `bar-over` : ``}`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.min(value2, 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        style={{
          width: `${Math.min(100, Math.max(0, value2))}%`,
        }}
      />
    </div>
  );
}
export function SummaryCard({ label, cents, strong }) {
  return (
    <div
      className={`${strong ? `box-strong` : `box`} ${cents < 0 ? `danger` : ``} px-1.5 py-2 sm:p-3 min-w-0`}
    >
      <p className="label">{label}</p>
      <Money cents={cents} className="text-xs sm:text-base md:text-lg" />
    </div>
  );
}
export function PageHeader({ children, actions }) {
  return (
    <div
      data-tour="titulo"
      className="flex flex-wrap items-center justify-between gap-3 mb-5"
    >
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
        {children}
      </h1>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
export function Modal({ title, onClose, children }) {
  useEffect(() => {
    let value = (item) => item.key === `Escape` && onClose();
    window.addEventListener(`keydown`, value);
    return () => window.removeEventListener(`keydown`, value);
  }, [onClose]);
  // portal: a janela vai direto para o <body>, para não ficar presa dentro
  // de um cartão com efeito de vidro (backdrop-filter prende o position: fixed)
  return createPortal(
    <div
      className="modal-fundo fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6 bg-ink/30 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal-folha box-strong !bg-white/90 w-full md:max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain p-6 max-md:pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))] rounded-b-none md:rounded-[var(--radius)]"
        onClick={(item) => item.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          <button aria-label="Fechar" onClick={onClose} className="btn !p-1.5">
            <XIcon size={18} strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
export function Field({ label, children, error }) {
  return (
    <label className="block mb-3">
      <span className="label block mb-1">{label}</span>
      {children}
      {error && (
        <span className="block text-sm font-bold mt-1">
          {`! `}
          {error}
        </span>
      )}
    </label>
  );
}
export function SegmentedControl({ value, options, onChange, label, tour }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid box !rounded-full p-1 gap-1"
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((item) => (
        <button
          key={item.value}
          data-tour={tour ? `${tour}-${item.value}` : undefined}
          type="button"
          role="radio"
          aria-checked={value === item.value}
          onClick={() => onChange(item.value)}
          className={`py-2.5 md:py-2 rounded-full text-sm md:text-xs font-semibold transition-colors ${value === item.value ? `selected` : `text-ink/70 hover:text-ink`}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
export function ChangeBadge({ prev, cur, goodWhenUp }) {
  let value = percentChange(prev, cur);
  return value === null || value === 0 ? (
    <span className="num text-xs font-normal">—</span>
  ) : (
    <span
      className={`num text-xs ${(goodWhenUp ? value < 0 : value > 0) ? `danger px-1` : ``}`}
    >
      {value > 0 ? `▲` : `▼`}
      {` `}
      {Math.abs(value)}%
    </span>
  );
}
export function LineItem({ name, extra, cents }) {
  return (
    <div className="flex justify-between gap-2 p-2 border-b border-line last:border-b-0 text-sm">
      <span>
        {name}
        {` `}
        <span className="num text-xs">{extra}</span>
      </span>
      <Money cents={cents} />
    </div>
  );
}
export function DetailRow({ k: item, v: item2 }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-2 text-sm py-1">
      <span className="label">{item}</span>
      <span>{item2}</span>
    </div>
  );
}

// Assinatura de quem fez o app
export function Assinatura({ className = `` }) {
  return (
    <p className={`text-xs md:text-[11px] text-ink/65 ${className}`}>
      Desenvolvido por{" "}
      <span className="font-semibold text-ink/65">Genesis Tech Labs</span>
    </p>
  );
}
