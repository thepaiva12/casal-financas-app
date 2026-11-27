import {
  MessageCircle as MessageCircleIcon,
  Pencil as PencilIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { GROUP_LABELS } from "../lib/categorias";
import { whatsappLink } from "../lib/compartilhar";
import { formatMoney } from "../lib/dinheiro";
import { useMemberName, useStore } from "../store/store";
import { Comments } from "./Comentarios";
import { Modal } from "./ui";
import { formatDateTime } from "../lib/datas";
export { formatDateTime };
export const FIELD_LABELS = {
  amountCents: `Valor`,
  name: `Nome`,
  description: `Descrição`,
  status: `Status`,
  payer: `Quem paga`,
  split: `Divisão`,
  dueDate: `Vencimento`,
  categoryId: `Categoria`,
  kind: `Tipo`,
  date: `Data`,
  spentBy: `Quem gastou`,
  targetCents: `Valor alvo`,
  shares: `Divisão`,
  deletedAt: `Lixeira`,
  group: `Grupo`,
  archived: `Arquivada`,
  sources: `Sai de`,
  endMonth: `Encerrada em`,
  recurring: `Fixa`,
  installments: `Parcelas`,
  installmentNumber: `Parcela`,
  installmentTotal: `Total de parcelas`,
  startMonth: `Começa em`,
  dueDay: `Dia do vencimento`,
  receiptId: `Comprovante`,
};
export const plural = (item, item2, item3) =>
  `${item} ${item === 1 ? item2 : item3}`;
export const HIDDEN_FIELDS = new Set([
  `paidAt`,
  `paidBy`,
  `deletedBy`,
  `shares`,
  `icon`,
]);
export function formatFieldValue(item, item2, item3) {
  return item2 == null
    ? `—`
    : item.endsWith(`Cents`) && typeof item2 == `number`
      ? formatMoney(item2)
      : item === `status`
        ? item2 === `paid`
          ? `paga`
          : `a pagar`
        : item === `group`
          ? (GROUP_LABELS[item2] ?? String(item2))
          : item === `archived` || item === `recurring`
            ? item2
              ? `sim`
              : `não`
            : item === `receiptId`
              ? item2
                ? `anexado`
                : `—`
              : item === `installments` && typeof item2 == `object`
                ? `${item2.start} de ${item2.total}`
                : item === `sources` && typeof item2 == `object`
                  ? Object.entries(item2)
                      .map(
                        ([item4, item5]) =>
                          `${item3(item4)}: ${item5 === `salary` ? `salário` : `freela`}`,
                      )
                      .join(`, `)
                  : item === `payer` || item === `spentBy`
                    ? item3(String(item2))
                    : item === `kind`
                      ? ({
                          personal: `pessoal`,
                          household: `da casa`,
                          salary: `salário`,
                          freelance: `freela`,
                        }[String(item2)] ?? String(item2))
                      : item === `split` && typeof item2 == `object`
                        ? ({
                            equal: `meio a meio`,
                            income: `proporcional`,
                            fixed: `valores fixos`,
                          }[item2.mode] ?? ``)
                        : String(item2);
}
export function describeEvent(item, item2) {
  let value = <b>{item2(item.by)}</b>;
  switch (item.action) {
    case `create`:
      return (
        <>
          {value}
          {` criou`}
        </>
      );
    case `delete`:
      return (
        <>
          {value}
          {` moveu para a lixeira`}
        </>
      );
    case `restore`:
      return (
        <>
          {value}
          {` restaurou`}
        </>
      );
    case `paid`:
      return (
        <>
          {value}
          {` marcou como `}
          <b>paga</b>
        </>
      );
    case `import`:
      return (
        <>
          {value}
          {` importou `}
          {item.entityLabel}
          {` (`}
          {plural(Number(item.meta?.gastos ?? 0), `gasto`, `gastos`)}
          {`, `}
          {plural(Number(item.meta?.entradas ?? 0), `entrada`, `entradas`)})
        </>
      );
    case `clone`:
      return (
        <>
          {value}
          {` clonou `}
          {item.entityLabel}
          {` (`}
          {plural(Number(item.meta?.bills ?? 0), `conta`, `contas`)}
          {`, `}
          {plural(Number(item.meta?.incomes ?? 0), `entrada`, `entradas`)})
        </>
      );
    default: {
      let items = Object.entries(item.changes ?? {}).filter(
        ([item3]) => !HIDDEN_FIELDS.has(item3),
      );
      return items.length === 0 && item.changes && `shares` in item.changes ? (
        <>Divisão recalculada porque as entradas do mês mudaram</>
      ) : items.length === 0 ? (
        <>
          {value}
          {` editou`}
        </>
      ) : (
        <>
          {value}
          {` alterou`}
          {` `}
          {items.map(([item3, item4], item5) => (
            <span key={item3}>
              {item5 > 0 && `, `}
              <b>{FIELD_LABELS[item3] ?? item3}</b>
              {`: `}
              <s>{formatFieldValue(item3, item4.from, item2)}</s>
              {` → `}
              {formatFieldValue(item3, item4.to, item2)}
            </span>
          ))}
        </>
      );
    }
  }
}
export const COLLECTION_LABELS = {
  billOccurrences: `contas`,
  expenses: `gastos`,
  incomes: `entradas`,
  goals: `metas`,
};
export function ItemDetails({
  coll,
  item,
  title,
  children,
  onClose,
  onEdit,
  onDelete,
  shareText,
}) {
  let { state, remove } = useStore(),
    value = useMemberName(),
    items = state.history.filter((entry) => entry.entityId === item.id);
  return (
    <Modal title={title} onClose={onClose}>
      <div className="mb-3">{children}</div>
      <p className="text-xs border-y border-line py-2 mb-3">
        {`Criado por `}
        {value(item.createdBy)}
        {` em `}
        {formatDateTime(item.createdAt)}
        {item.rev > 1 && (
          <>
            {` `}
            {`· Editado por `}
            {value(item.updatedBy)}
            {` em `}
            {formatDateTime(item.updatedAt)}
          </>
        )}
      </p>
      {shareText && (
        <a
          className="btn btn-sm inline-flex items-center gap-1 mb-3"
          href={whatsappLink(shareText)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircleIcon size={14} strokeWidth={2.5} />
          {` Avisar pelo WhatsApp`}
        </a>
      )}
      {COLLECTION_LABELS[coll] && (
        <div className="mb-3">
          <Comments
            entity={{
              id: item.id,
              label: title,
              page: COLLECTION_LABELS[coll],
              month: item.month ?? new Date().toISOString().slice(0, 7),
            }}
          />
        </div>
      )}
      <p className="label mb-2">Histórico</p>
      <ol className="text-sm space-y-2 mb-4">
        {items.map((item2) => (
          <li key={item2.id}>
            <span className="num text-xs font-normal block">
              {formatDateTime(item2.at)}
            </span>
            {describeEvent(item2, value)}
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-xs">
            Sem alterações registradas neste aparelho.
          </li>
        )}
      </ol>
      <div className="flex gap-2">
        {onEdit && (
          <button
            className="btn btn-sm flex items-center gap-1"
            onClick={onEdit}
          >
            <PencilIcon size={14} strokeWidth={2.5} />
            {` Editar`}
          </button>
        )}
        <button
          className="btn btn-sm flex items-center gap-1"
          onClick={() => {
            if (onDelete) return onDelete();
            remove(coll, item.id);
            onClose();
          }}
        >
          <TrashIcon size={14} strokeWidth={2.5} />
          {` Mover para a lixeira`}
        </button>
      </div>
    </Modal>
  );
}
