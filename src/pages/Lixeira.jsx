import { formatDateTime } from "../lib/datas";
import { Money, PageHeader } from "../components/ui";
import { useMemberName, useStore } from "../store/store";
export const TRASH_COLLECTIONS = [
  {
    coll: `billOccurrences`,
    label: `Conta`,
  },
  {
    coll: `expenses`,
    label: `Gasto`,
  },
  {
    coll: `incomes`,
    label: `Entrada`,
  },
  {
    coll: `goals`,
    label: `Meta`,
  },
  {
    coll: `cardPurchases`,
    label: `Compra no cartão`,
  },
  {
    coll: `cards`,
    label: `Cartão`,
  },
];
export const TRASH_DAY_MS = 864e5;
export function TrashPage() {
  let { state, restore } = useStore(),
    value = useMemberName(),
    value2 = TRASH_COLLECTIONS.flatMap(({ coll, label }) =>
      state[coll]
        .filter((item) => item.deletedAt)
        .map((item) => ({
          coll: coll,
          label: label,
          d: item,
        })),
    ).sort((item, item2) => item2.d.deletedAt.localeCompare(item.d.deletedAt));
  return (
    <div>
      <PageHeader>Lixeira</PageHeader>
      <p className="text-sm mb-4">
        Itens excluídos ficam aqui por 30 dias e podem ser restaurados.
      </p>
      <div className="box">
        {value2.map(({ coll, label, d: item }) => {
          let value3 = Math.max(
            0,
            30 -
              Math.floor(
                (Date.now() - new Date(item.deletedAt).getTime()) /
                  TRASH_DAY_MS,
              ),
          );
          return (
            <div
              key={item.id}
              className="flex flex-wrap justify-between items-center gap-2 p-2 border-b border-line last:border-b-0 text-sm"
            >
              <span>
                <span className="tag mr-1">{label}</span>
                <b>{item.name ?? item.description}</b>
                {` `}
                {item.amountCents !== undefined && (
                  <Money cents={item.amountCents} />
                )}
                <span className="block text-xs">
                  {`Excluído por `}
                  {value(item.deletedBy)}
                  {` em `}
                  {formatDateTime(item.deletedAt)}
                  {` · apaga de vez em `}
                  {value3}
                  {` dias`}
                </span>
              </span>
              <button
                className="btn btn-sm"
                onClick={() => {
                  restore(coll, item.id);
                  // gasto pago com meta: volta junto o uso da meta
                  if (coll === `expenses`)
                    for (const mov of state.goalMovements)
                      if (mov.expenseId === item.id && mov.deletedAt)
                        restore(`goalMovements`, mov.id);
                  // meta: volta junto o saldo guardado nela
                  if (coll === `goals`)
                    for (const mov of state.goalMovements)
                      if (mov.goalId === item.id && mov.deletedAt)
                        restore(`goalMovements`, mov.id);
                  if (coll === `goalMovements` && item.expenseId) {
                    const gasto = state.expenses.find(
                      (e) => e.id === item.expenseId,
                    );
                    if (gasto?.deletedAt) restore(`expenses`, gasto.id);
                  }
                }}
              >
                Restaurar
              </button>
            </div>
          );
        })}
        {value2.length === 0 && <p className="p-4">A lixeira está vazia.</p>}
      </div>
    </div>
  );
}
