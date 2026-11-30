import { Money } from "./ui";

// Gráfico de rosca: fatias com a cor de cada grupo e o total no meio
export function Donut({ slices, total, label = `Total`, className = `size-44` }) {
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
          strokeWidth="16"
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
                strokeWidth="16"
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
        <Money cents={total} className="text-[11px] min-[400px]:text-sm sm:text-base" />
        <span className="text-[10px] sm:text-[11px] text-ink/55 font-semibold">{label}</span>
      </div>
    </div>
  );
}
