import { Money } from "./ui";

// Gráfico de rosca: fatias com a cor de cada grupo e o total no meio
export function Donut({ slices, total, label = `Total`, className = `size-44`, stroke = 16 }) {
  const R = 52,
    C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className={`relative shrink-0 ${className}`}>
      <svg viewBox="0 0 140 140" className="size-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={R}
          fill="none"
          strokeWidth={stroke}
          stroke="color-mix(in srgb, var(--navy) 8%, transparent)"
        />

        {total > 0 &&
          slices.map((item) => {
            const len = (item.cents / total) * C;
            const el = (
              <circle
                key={item.key}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                strokeWidth={stroke}
                stroke={item.color}
                strokeDasharray={`${Math.max(0, len - 2)} ${C}`}
                strokeDashoffset={-acc}
                strokeLinecap="round"
              />
            );
            acc += len;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <Money cents={total} className="text-xs md:text-[9.5px] tracking-tight min-[400px]:text-xs sm:text-base" />
        <span className="max-[399px]:hidden text-xs md:text-[10px] sm:text-[11px] text-ink/70 font-semibold">{label}</span>
      </div>
    </div>
  );
}
