import { useMemberName } from "../store/store";
import { Money } from "./ui";
export function LeftoverForecast({ rows, monthName }) {
  let value = useMemberName();
  return rows.length === 0 ? null : (
    <div className="box p-3 mb-4" aria-live="polite">
      <p className="label mb-2">
        {`Quanto vai sobrar em `}
        {monthName}
      </p>
      {rows.map((member) => (
        <div key={member.uid} className="mb-2 last:mb-0">
          <p className="text-sm font-bold">
            {`Caixa `}
            {value(member.uid)}
          </p>
          <div className="flex justify-between text-sm">
            <span>Hoje (previsto)</span>
            <Money cents={member.before} />
          </div>
          <div className="flex justify-between text-sm">
            <span>Este lançamento</span>
            <Money cents={-member.impact} />
          </div>
          <div
            className={`flex justify-between text-sm border-t border-line pt-1 mt-1 ${member.negative ? `danger px-1` : ``}`}
          >
            <span className="font-bold">Vai sobrar</span>
            <Money cents={member.after} />
          </div>
          {member.negative && (
            <p className="text-xs font-bold mt-1">
              {`! `}
              {value(member.uid)}
              {` fica no negativo. Você ainda pode salvar.`}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
