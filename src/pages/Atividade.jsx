import { useState } from "react";
import { describeEvent, formatDateTime } from "../components/DetalhesItem";
import { PageHeader, SegmentedControl } from "../components/ui";
import { useMemberName, useStore } from "../store/store";
export const ENTITY_LABELS = {
  income: `Entrada`,
  bill: `Conta`,
  billOccurrence: `Conta`,
  expense: `Gasto`,
  goal: `Meta`,
  goalMovement: `Meta`,
  month: `Mês`,
  category: `Categoria`,
};
export function ActivityPage() {
  let { state, members } = useStore(),
    value = useMemberName(),
    [value2, value3] = useState(`all`),
    value4 = state.history
      .filter((item) => value2 === `all` || item.by === value2)
      .slice(0, 200);
  return (
    <div>
      <PageHeader>Atividade</PageHeader>
      <div className="max-w-sm mb-4">
        <SegmentedControl
          label="Filtrar por pessoa"
          value={value2}
          onChange={value3}
          options={[
            {
              value: `all`,
              label: `Todos`,
            },
            ...members.map((item) => ({
              value: item,
              label: value(item),
            })),
          ]}
        />
      </div>
      <ol className="box">
        {value4.map((item) => (
          <li
            key={item.id}
            className="p-2 border-b border-line last:border-b-0 text-sm"
          >
            <span className="num text-xs font-normal">
              {formatDateTime(item.at)}
            </span>
            {` `}
            <span className="tag ml-1">{ENTITY_LABELS[item.entity]}</span>
            <div>
              {describeEvent(item, value)}
              {` `}
              {![`clone`, `import`].includes(item.action) && (
                <b>“{item.entityLabel}”</b>
              )}
            </div>
          </li>
        ))}
        {value4.length === 0 && (
          <li className="p-4">
            Nada por aqui ainda. Tudo o que vocês lançarem aparece nesta lista.
          </li>
        )}
      </ol>
    </div>
  );
}
