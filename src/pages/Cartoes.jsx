import {
  CreditCard as CreditCardIcon,
  Pencil as PencilIcon,
  Plus as PlusIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { useState } from "react";
import {
  Field,
  MemberTag,
  Modal,
  Money,
  PageHeader,
  SegmentedControl,
} from "../components/ui";
import { committedLimit, invoiceFor, invoiceMonths } from "../lib/cartao";
import { addMonths, monthLabel, monthOf, today } from "../lib/datas";
import { formatMoney, parseMoney } from "../lib/dinheiro";
import { useMemberName, useStore } from "../store/store";

export function CardsPage() {
  const { state } = useStore();
  const [editando, setEditando] = useState(null); // null | "novo" | cartão
  const cartoes = (state.cards ?? []).filter((c) => !c.deletedAt);
  return (
    <div>
      <PageHeader
        actions={
          <button
            className="btn btn-sm btn-ink flex items-center gap-1"
            onClick={() => setEditando(`novo`)}
          >
            <PlusIcon size={14} strokeWidth={2.5} /> Novo cartão
          </button>
        }
      >
        Cartões de crédito
      </PageHeader>
      <p className="text-sm text-ink/60 -mt-2 mb-5 max-w-2xl">
        Lance as compras no cartão pelo botão <b>+ Gasto</b>, escolhendo o
        cartão em “Pagar com”. Cada fatura vira uma conta do mês em que vence,
        e as parcelas caem sozinhas nos meses seguintes.
      </p>
      {cartoes.length === 0 ? (
        <div className="box p-6 text-center">
          <CreditCardIcon size={28} className="mx-auto text-ink/40 mb-2" />
          <p className="font-semibold">Nenhum cartão cadastrado</p>
          <p className="text-sm text-ink/60 mb-4">
            Cadastre o cartão com o dia do fechamento e do vencimento da fatura.
          </p>
          <button className="btn btn-ink" onClick={() => setEditando(`novo`)}>
            <PlusIcon size={16} strokeWidth={2.5} /> Cadastrar cartão
          </button>
        </div>
      ) : (
        <div className="space-y-5" data-tour="cartoes">
          {cartoes.map((c) => (
            <CardBlock key={c.id} card={c} onEdit={() => setEditando(c)} />
          ))}
        </div>
      )}
      {editando && (
        <CardForm
          card={editando === `novo` ? null : editando}
          onClose={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function CardBlock({ card, onEdit }) {
  const { state, members, remove } = useStore();
  const memberName = useMemberName();
  const atual = monthOf(today());
  const compras = state.cardPurchases ?? [];
  const meses = invoiceMonths(card, compras, state.billOccurrences).filter((m) => m >= addMonths(atual, -2));
  const padrao = meses.find((m) => m >= atual) ?? meses[meses.length - 1] ?? atual;
  const [mes, setMes] = useState(padrao);
  const ocorrencia = (m) =>
    state.billOccurrences.find((o) => o.id === `fatura_${card.id}_${m}` && !o.deletedAt);
  const atualPaga = ocorrencia(atual)?.status === `paid`;
  const usado = committedLimit(card, compras, atual, atualPaga, state.billOccurrences);
  const fatura = invoiceFor(card, compras, mes, members, {}, state.billOccurrences);
  const occ = ocorrencia(mes);
  const pct = card.limitCents ? Math.min(100, (usado / card.limitCents) * 100) : 0;

  function apagarCompra(p) {
    if (
      confirm(
        `Apagar a compra "${p.description}" inteira (${p.installments}× de parcelas)? Ela vai para a lixeira.`,
      )
    )
      remove(`cardPurchases`, p.id);
  }

  return (
    <section className="box p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="size-11 rounded-xl grid place-items-center text-white" style={{ background: `var(--fill)` }}>
            <CreditCardIcon size={20} />
          </span>
          <div>
            <h2 className="font-bold text-lg leading-tight flex items-center gap-2">
              {card.name} <MemberTag uid={card.owner} />
            </h2>
            <p className="text-xs text-ink/55">
              Fecha dia {card.closingDay} · vence dia {card.dueDay}
            </p>
          </div>
        </div>
        <span className="flex gap-1">
          <button className="btn btn-sm" onClick={onEdit} aria-label={`Editar ${card.name}`}>
            <PencilIcon size={14} /> Editar
          </button>
        </span>
      </div>

      {card.limitCents ? (
        <div className="mb-5">
          <div className={`bar ${usado > card.limitCents ? `bar-over` : ``}`}>
            <div style={{ width: `${pct}%` }} />
          </div>
          <p className="flex justify-between text-sm mt-1.5">
            <span>
              Comprometido <Money cents={usado} className="font-semibold" />
            </span>
            <span className="text-ink/60">
              Livre <Money cents={Math.max(0, card.limitCents - usado)} /> de{" "}
              <Money cents={card.limitCents} />
            </span>
          </p>
        </div>
      ) : (
        <p className="text-sm mb-5">
          Parcelas que ainda vão vencer: <Money cents={usado} className="font-semibold" />
        </p>
      )}

      {meses.length === 0 ? (
        <p className="text-sm text-ink/60">Nenhuma compra lançada neste cartão.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-3" role="tablist" aria-label="Faturas">
            {meses.slice(0, 8).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={m === mes}
                onClick={() => setMes(m)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${m === mes ? `selected` : `bg-white/60 border border-line text-ink/70`}`}
              >
                {monthLabel(m)}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-line overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-white/50 border-b border-line">
              <span className="font-semibold">
                Fatura de {monthLabel(mes)} · vence {fatura.dueDate.slice(8)}/{fatura.dueDate.slice(5, 7)}
              </span>
              <span className="flex items-center gap-2">
                {occ?.status === `paid` ? (
                  <span className="tag tag-ok">✓ Paga</span>
                ) : (
                  <span className="tag tag-dashed">Em aberto</span>
                )}
                <Money cents={fatura.total} className="font-bold" />
              </span>
            </div>
            <ul className="divide-y divide-line">
              {fatura.items.map(({ purchase: p, number, total, amount }) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="font-semibold block truncate">{p.description}</span>
                    <span className="text-xs text-ink/55">
                      {p.date.slice(8)}/{p.date.slice(5, 7)} ·{" "}
                      {p.fromBill
                        ? `conta fixa`
                        : total > 1
                          ? `parcela ${number}/${total}`
                          : `à vista`}{" "}
                      ·{" "}
                      {memberName(p.payer)}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Money cents={amount} />
                    {p.fromBill ? (
                      <span className="size-8" title="Conta paga no cartão: mude em Contas" />
                    ) : (
                      <button
                        className="size-8 grid place-items-center rounded-xl text-ink/45 hover:text-[var(--danger-fg)] hover:bg-white/80"
                        aria-label={`Apagar ${p.description}`}
                        onClick={() => apagarCompra(p)}
                      >
                        <TrashIcon size={15} />
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-ink/55 mt-2">
            Para marcar a fatura como paga, vá em Contas de {monthLabel(mes)}.
          </p>
        </>
      )}
    </section>
  );
}

function CardForm({ card, onClose }) {
  const { state, members, create, update, remove } = useStore();
  const memberName = useMemberName();
  const [nome, setNome] = useState(card?.name ?? ``);
  const [fecha, setFecha] = useState(String(card?.closingDay ?? 3));
  const [vence, setVence] = useState(String(card?.dueDay ?? 10));
  const [limite, setLimite] = useState(
    card?.limitCents ? formatMoney(card.limitCents).replace(/R\$\s?/, ``) : ``,
  );
  const [dono, setDono] = useState(card?.owner ?? state.me);
  const [erro, setErro] = useState(null);

  function salvar() {
    const f = Number(fecha), v = Number(vence);
    if (!nome.trim()) return setErro(`Dê um nome, como Nubank ou Itaú`);
    if (!Number.isInteger(f) || f < 1 || f > 31) return setErro(`Dia do fechamento entre 1 e 31`);
    if (!Number.isInteger(v) || v < 1 || v > 31) return setErro(`Dia do vencimento entre 1 e 31`);
    const lim = limite.trim() ? parseMoney(limite) : null;
    if (limite.trim() && lim === null) return setErro(`Limite inválido, como 5.000,00`);
    const dados = { name: nome.trim().slice(0, 40), closingDay: f, dueDay: v, limitCents: lim, owner: dono };
    if (card) update(`cards`, card.id, dados);
    else create(`cards`, dados);
    onClose();
  }
  function apagar() {
    const contasNoCartao = state.bills.filter(
      (b) => b.viaCard === card.id && !b.deletedAt,
    );
    if (
      !confirm(
        `Apagar o cartão ${card.name}? As compras dele vão para a lixeira (30 dias) e as faturas em aberto saem de Contas.` +
          (contasNoCartao.length
            ? ` ${contasNoCartao.length === 1 ? `A conta paga nele volta` : `As ${contasNoCartao.length} contas pagas nele voltam`} a ser cobrada${contasNoCartao.length === 1 ? `` : `s`} à parte.`
            : ``),
      )
    )
      return;
    // 1º o cartão: assim a fatura automática para de recalcular enquanto
    // o resto é apagado (duas gravações na mesma fatura o servidor recusa)
    remove(`cards`, card.id);
    // faturas em aberto saem de Contas; as pagas ficam no histórico
    for (const o of state.billOccurrences)
      if (o.cardId === card.id && !o.deletedAt && o.status !== `paid`)
        remove(`billOccurrences`, o.id);
    // contas pagas no cartão voltam a ser contas normais (senão sumiriam do caixa)
    for (const b of contasNoCartao) update(`bills`, b.id, { viaCard: null });
    for (const o of state.billOccurrences)
      if (o.viaCard === card.id && !o.deletedAt)
        update(`billOccurrences`, o.id, { viaCard: null });
    for (const p of state.cardPurchases ?? [])
      if (p.cardId === card.id && !p.deletedAt) remove(`cardPurchases`, p.id);
    onClose();
  }
  return (
    <Modal title={card ? `Editar cartão` : `Novo cartão`} onClose={onClose}>
      <Field label="Nome do cartão" error={erro}>
        <input className="field" placeholder="Nubank" autoFocus value={nome} onChange={(e) => { setNome(e.target.value); setErro(null); }} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Dia do fechamento">
          <input className="field num" inputMode="numeric" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Field>
        <Field label="Dia do vencimento">
          <input className="field num" inputMode="numeric" value={vence} onChange={(e) => setVence(e.target.value)} />
        </Field>
      </div>
      <Field label="Limite (opcional)">
        <input className="field num" inputMode="decimal" placeholder="5.000,00" value={limite} onChange={(e) => setLimite(e.target.value)} />
      </Field>
      {members.length > 1 && (
        <div className="mb-3">
          <span className="label block mb-1">De quem é o cartão</span>
          <SegmentedControl
            label="De quem é o cartão"
            value={dono}
            onChange={setDono}
            options={[
              ...members.map((m) => ({ value: m, label: memberName(m) })),
              { value: `both`, label: memberName(`both`) },
            ]}
          />
        </div>
      )}
      <p className="text-xs text-ink/55 mb-3">
        Compras feitas no dia do fechamento ou depois vão para a fatura seguinte.
      </p>
      <button className="btn btn-ink w-full" onClick={salvar}>
        {card ? `Salvar alteração` : `Cadastrar cartão`}
      </button>
      {card && (
        <button className="btn w-full mt-2" onClick={apagar}>
          <TrashIcon size={14} /> Apagar cartão
        </button>
      )}
    </Modal>
  );
}
