import {
  Calendar as CalendarIcon,
  Layers as LayersIcon,
  Pencil as PencilIcon,
  PiggyBank as GoalIcon,
  Plus as PlusIcon,
  Target as TargetIcon,
  Trash2 as TrashIcon,
  Wallet as WalletIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { LeftoverForecast } from "../components/Previsao";
import {
  Field,
  MemberTag,
  Modal,
  Money,
  PageHeader,
  ProgressBar,
  SegmentedControl,
} from "../components/ui";
import {
  goalBalance,
  goalPlan,
  goalStatus,
  isValidInstallment,
} from "../lib/calculos";
import { DAILY_CATEGORY_ID } from "../lib/categorias";
import {
  addMonths,
  currentMonth,
  monthLabel,
  monthsBetween,
  monthOf,
  today,
} from "../lib/datas";
import { formatMoney, parseMoney } from "../lib/dinheiro";
import { computeShares } from "../lib/divisao";
import { useMonth } from "../store/mes";
import { useMemberName, useMonthData, useStore } from "../store/store";
import { ReserveCard } from "../features/saude";
export const GOAL_STATUS_LABELS = {
  "on-track": `No ritmo`,
  behind: `! Atrasada`,
  reached: `✓ Atingida`,
  "no-deadline": `Sem prazo`,
};
// Anel de progresso (SVG) com a cor de destaque do tema
function ProgressRing({ pct, size = 64 }) {
  const r = (size - 8) / 2,
    c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="6" stroke="var(--sky)" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        stroke="var(--navy-2)"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(100, pct) / 100)}
        className="transition-all duration-500"
      />
    </svg>
  );
}

function ResumoItem({ icon: Icon, label, cents }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <span className="size-10 shrink-0 rounded-2xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)]">
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-ink/55">{label}</span>
        <Money cents={cents} className="text-base sm:text-xl" />
      </span>
    </div>
  );
}

const pctDe = (v, alvo) => (alvo > 0 ? Math.min(100, Math.round((Math.max(v, 0) / alvo) * 100)) : 0);

export function GoalsPage() {
  let { state, members } = useStore(),
    [value, value2] = useState(`all`),
    [isOpen, isOpen2] = useState(false),
    [selectedItem, selectedItem2] = useState(null),
    [editando, setEditando] = useState(null),
    [aberta, setAberta] = useState(null),
    value3 = currentMonth(),
    items = state.goals.filter(
      (item) =>
        !item.deletedAt &&
        item.status === `active` &&
        (value === `all` || item.owner === value),
    ),
    value4 = (item) =>
      goalBalance(
        state.goalMovements.filter((movement) => movement.goalId === item),
      ),
    value5 = (item) =>
      state.goalMovements
        .filter((item2) => !item2.deletedAt)
        .reduce(
          (item2, item3) =>
            item2 +
            (item3.kind === `deposit` ? 1 : -1) * (item3.shares[item] ?? 0),
          0,
        );
  // Soma das metas ativas (respeita o filtro)
  const alvo = items.reduce((t, g) => t + g.targetCents, 0),
    guardado = items.reduce(
      (t, g) => t + Math.min(Math.max(value4(g.id), 0), g.targetCents),
      0,
    ),
    falta = Math.max(alvo - guardado, 0),
    pct = pctDe(guardado, alvo),
    // a janela de detalhe sempre mostra a versão atual da meta
    metaAberta = aberta ? state.goals.find((g) => g.id === aberta && !g.deletedAt) : null;
  return (
    <div>
      <PageHeader
        actions={
          <button
            className="btn btn-sm btn-ink flex items-center gap-1"
            onClick={() => isOpen2(true)}
          >
            <PlusIcon size={14} strokeWidth={2.5} />
            {` Nova meta`}
          </button>
        }
      >
        Metas
      </PageHeader>

      <section
        data-tour="metas-soma"
        className="box-strong p-4 sm:p-5 mb-4 grid grid-cols-2 lg:grid-cols-4 gap-4 items-center"
      >
        <ResumoItem icon={TargetIcon} label="Objetivo total" cents={alvo} />
        <ResumoItem icon={LayersIcon} label="Guardado" cents={guardado} />
        <ResumoItem icon={WalletIcon} label="Falta" cents={falta} />
        <div className="flex items-center gap-3">
          <span className="relative grid place-items-center">
            <ProgressRing pct={pct} />
            <span className="absolute text-sm font-bold num">{pct}%</span>
          </span>
          <span>
            <span className="block text-xs font-semibold text-ink/55">Progresso geral</span>
            <span className="text-sm font-semibold text-[var(--navy-2)]">
              {`${items.length} ${items.length === 1 ? `meta` : `metas`}`}
            </span>
          </span>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="w-full sm:w-96">
          <SegmentedControl
            label="Filtro"
            value={value}
            onChange={value2}
            options={[
              { value: `all`, label: `Todas` },
              ...members.map((item) => ({
                value: item,
                label: state.household.memberNames[item],
              })),
              ...(members.length > 1 ? [{ value: `both`, label: `Casal` }] : []),
            ]}
          />
        </div>
        <div data-tour="metas-saldos" className="flex flex-wrap gap-2 text-sm">
          {members.map((item) => (
            <span key={item} className="box px-3 py-1.5 flex items-center gap-2">
              <MemberTag uid={item} />
              <Money cents={value5(item)} />
            </span>
          ))}
          {members.length > 1 && (
            <span className="box-strong px-3 py-1.5 flex items-center gap-2">
              <span className="text-xs font-semibold text-ink/55">Casal</span>
              <Money cents={members.reduce((t, m) => t + value5(m), 0)} />
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => {
          let saldo = value4(item.id),
            p = pctDe(saldo, item.targetCents),
            status = goalStatus(item.targetCents, saldo, item.startMonth, value3, item.targetMonth);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setAberta(item.id)}
              aria-label={`Abrir meta ${item.name}`}
              className="box-strong p-4 flex gap-4 items-center text-left w-full transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-[var(--navy-2)]"
            >
              <span className="size-16 shrink-0 rounded-2xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)]">
                <GoalIcon size={28} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 mb-1">
                  <MemberTag uid={item.owner} />
                  {status === `behind` && <span className="tag tag-danger">Atrasada</span>}
                  {status === `reached` && <span className="tag tag-ok">✓ Atingida</span>}
                </span>
                <span className="block font-bold truncate">{item.name}</span>
                <span className="block text-sm mb-2">
                  <Money cents={saldo} className="text-[var(--navy-2)]" />
                  {` de `}
                  <Money cents={item.targetCents} />
                </span>
                <span className="flex items-center gap-2">
                  <span className="flex-1">
                    <ProgressBar value={saldo} max={item.targetCents} label={item.name} />
                  </span>
                  <span className="text-xs font-bold num w-9 text-right">{p}%</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {items.length === 0 && (
        <p className="box p-4">Nenhuma meta ativa. Crie uma, como “Tênis novo”.</p>
      )}

      <div className="mt-6 max-w-xl">
        <ReserveCard />
      </div>

      {metaAberta && (
        <GoalDetailDialog
          goal={metaAberta}
          balance={value4(metaAberta.id)}
          onClose={() => setAberta(null)}
          onMove={(kind) => selectedItem2({ goal: metaAberta, kind })}
          onEdit={() => setEditando(metaAberta)}
        />
      )}
      {isOpen && <NewGoalDialog onClose={() => isOpen2(false)} />}
      {editando && (
        <NewGoalDialog
          goal={editando}
          balance={value4(editando.id)}
          onClose={() => setEditando(null)}
        />
      )}
      {selectedItem && (
        <GoalMovementDialog
          goal={selectedItem.goal}
          kind={selectedItem.kind}
          balance={value4(selectedItem.goal.id)}
          onClose={() => selectedItem2(null)}
        />
      )}
    </div>
  );
}

// Janela da meta: progresso, números, prazo e ações
function GoalDetailDialog({ goal, balance, onClose, onMove, onEdit }) {
  const { remove } = useStore(),
    [erro, setErro] = useState(null),
    mes = currentMonth(),
    falta = Math.max(goal.targetCents - Math.max(balance, 0), 0),
    p = pctDe(balance, goal.targetCents),
    status = goalStatus(goal.targetCents, balance, goal.startMonth, mes, goal.targetMonth),
    plano = goal.targetMonth ? goalPlan(goal.targetCents, balance, mes, goal.targetMonth) : null;
  function excluir() {
    if (balance > 0)
      return setErro(
        `Esta meta ainda tem ${formatMoney(balance)} guardados. Use “Devolver ao caixa” ou “Usar na compra” para zerar antes de excluir.`,
      );
    if (!confirm(`Excluir a meta “${goal.name}”? Ela vai para a Lixeira.`)) return;
    remove(`goals`, goal.id);
    onClose();
  }
  const Num = ({ icon: Icon, label, children }) => (
    <div className="flex items-center gap-3">
      <span className="size-9 shrink-0 rounded-xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)]">
        <Icon size={18} strokeWidth={2} />
      </span>
      <span>
        <span className="block text-xs text-ink/55">{label}</span>
        <span className="font-bold">{children}</span>
      </span>
    </div>
  );
  return (
    <Modal title={goal.name} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <MemberTag uid={goal.owner} />
        <span
          className={`tag ${status === `behind` ? `tag-danger` : status === `no-deadline` ? `tag-dashed` : `tag-ok`}`}
        >
          {GOAL_STATUS_LABELS[status]}
        </span>
      </div>
      <div className="flex items-center gap-3 mb-5">
        <span className="flex-1">
          <ProgressBar value={balance} max={goal.targetCents} label={goal.name} />
        </span>
        <span className="font-bold num">{p}%</span>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <Num icon={TargetIcon} label="Valor da meta">
          <Money cents={goal.targetCents} />
        </Num>
        <Num icon={LayersIcon} label="Guardado">
          <Money cents={balance} />
        </Num>
        <Num icon={WalletIcon} label="Falta">
          <Money cents={falta} />
        </Num>
        <Num icon={CalendarIcon} label="Prazo">
          {goal.targetMonth ? `Até ${monthLabel(goal.targetMonth)}` : `Sem prazo`}
        </Num>
      </div>
      {plano && plano.monthly > 0 && (
        <p className="box p-2 text-sm mb-4">
          {`Guarde `}
          <Money cents={plano.monthly} />
          {`/mês (≈ `}
          <Money cents={plano.weekly} />
          {`/semana) para chegar lá.`}
        </p>
      )}
      {!plano && goal.monthlyPlanCents > 0 && (
        <p className="box p-2 text-sm mb-4">
          {`Plano: `}
          <Money cents={goal.monthlyPlanCents} />
          {` por mês.`}
        </p>
      )}
      {erro && <p className="text-sm font-semibold text-[var(--danger-fg)] mb-3">{erro}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ink col-span-2 flex items-center justify-center gap-1" onClick={() => onMove(`deposit`)}>
          <PlusIcon size={16} strokeWidth={2.5} />
          {` Guardar`}
        </button>
        <button className="btn" onClick={() => onMove(`spend`)} disabled={balance <= 0}>
          Usar na compra
        </button>
        <button className="btn" onClick={() => onMove(`return`)} disabled={balance <= 0}>
          Devolver ao caixa
        </button>
      </div>
      <div className="flex gap-2 mt-2">
        <button className="btn flex-1 flex items-center justify-center gap-1" onClick={onEdit}>
          <PencilIcon size={15} />
          {` Editar meta`}
        </button>
        <button
          className="btn text-[var(--danger-fg)]"
          onClick={excluir}
          aria-label={`Excluir meta ${goal.name}`}
          title="Excluir meta"
        >
          <TrashIcon size={17} />
        </button>
      </div>
    </Modal>
  );
}
// valor em centavos no formato do campo (1234,56)
const centsToField = (c) => (c / 100).toFixed(2).replace(`.`, `,`);

export function NewGoalDialog({ onClose, goal = null, balance = 0 }) {
  let { state, members, create, update, remove } = useStore(),
    value = useMemberName(),
    // ao editar, o prazo conta a partir do mês em que a meta começou
    value2 = goal?.startMonth ?? currentMonth(),
    [value3, value4] = useState(goal?.name ?? ``),
    [value5, value6] = useState(goal ? centsToField(goal.targetCents) : ``),
    [value7, value8] = useState(goal?.owner ?? state.me),
    [value9, value10] = useState(
      goal
        ? goal.targetMonth
          ? String(monthsBetween(goal.startMonth, goal.targetMonth) + 1)
          : `0`
        : `6`,
    ),
    [selectedItem, selectedItem2] = useState(null),
    value11 = parseMoney(value5),
    value12 = Number(value9),
    value13 = value12 > 0 ? addMonths(value2, value12 - 1) : null,
    value14 = value11 && value13 ? goalPlan(value11, 0, value2, value13) : null;
  function ee() {
    if (!value3.trim()) return selectedItem2(`Dê um nome para a meta`);
    if (value11 === null)
      return selectedItem2(`Digite o valor alvo, como 600,00`);
    if (value9 && (!Number.isInteger(value12) || value12 < 0))
      return selectedItem2(`Prazo em meses inválido`);
    const dados = {
      name: value3.trim(),
      targetCents: value11,
      targetMonth: value13,
      owner: value7,
      split:
        value7 === `both`
          ? {
              mode: `equal`,
            }
          : null,
      monthlyPlanCents: value14?.monthly ?? null,
    };
    if (goal) update(`goals`, goal.id, dados);
    else
      create(`goals`, {
        ...dados,
        icon: null,
        startMonth: value2,
        status: `active`,
      });
    onClose();
  }
  function excluir() {
    if (balance > 0)
      return selectedItem2(
        `Esta meta ainda tem ${formatMoney(balance)} guardados. Use “Devolver ao caixa” ou “Usar na compra” para zerar antes de excluir.`,
      );
    if (!confirm(`Excluir a meta “${goal.name}”? Ela vai para a Lixeira.`)) return;
    remove(`goals`, goal.id);
    onClose();
  }
  return (
    <Modal title={goal ? `Editar meta` : `Nova meta`} onClose={onClose}>
      <Field label="Nome" error={selectedItem}>
        <input
          className="field"
          placeholder="Tênis novo"
          autoFocus
          value={value3}
          onChange={(event) => {
            value4(event.target.value);
            return selectedItem2(null);
          }}
        />
      </Field>
      <Field label="Valor alvo">
        <input
          className="field num"
          inputMode="decimal"
          placeholder="600,00"
          value={value5}
          onChange={(event) => value6(event.target.value)}
        />
      </Field>
      <div className={`mb-3 ${members.length === 1 ? `hidden` : ``}`}>
        <span className="label block mb-1">De quem</span>
        {members.length > 1 && (
          <SegmentedControl
            label="De quem"
            value={value7}
            onChange={value8}
            options={[
              ...members.map((item) => ({
                value: item,
                label: value(item),
              })),
              {
                value: `both`,
                label: `Casal`,
              },
            ]}
          />
        )}
      </div>
      <Field
        label={
          goal
            ? `Prazo em meses desde ${monthLabel(value2)} (0 = sem prazo)`
            : `Prazo em meses (0 = sem prazo)`
        }
      >
        <input
          className="field num"
          inputMode="numeric"
          value={value9}
          onChange={(event) => value10(event.target.value)}
        />
      </Field>
      {value14 && value13 && (
        <p className="box p-2 text-sm mb-3">
          {`Guarde `}
          <Money cents={value14.monthly} />
          {` por mês (≈ `}
          <Money cents={value14.weekly} />
          {` por semana) para chegar em `}
          {monthLabel(value13)}.
        </p>
      )}
      <button className="btn btn-ink w-full" onClick={ee}>
        {goal ? `Salvar` : `Criar meta`}
      </button>
      {goal && (
        <button className="btn w-full mt-2 text-[var(--danger-fg)]" onClick={excluir}>
          Excluir meta
        </button>
      )}
    </Modal>
  );
}
export function GoalMovementDialog({ goal, kind, balance, onClose }) {
  let { state, members, create } = useStore(),
    { month } = useMonth(),
    value = today(),
    value2 = monthOf(value),
    value3 = useMonthData(value2),
    [value4, value5] = useState(``),
    [name, name2] = useState(goal.name),
    [selectedItem, selectedItem2] = useState(null),
    value6 = parseMoney(value4),
    value7 = goal.owner === `both` ? `both` : goal.owner,
    result = useMemo(
      () =>
        value6 === null
          ? null
          : computeShares(value6, value7, goal.split, members, value3.incomes),
      [value6, value7, goal.split, members, value3.incomes],
    ),
    ee = {
      deposit: `Guardar em ${goal.name}`,
      spend: `Usar ${goal.name} na compra`,
      return: `Devolver de ${goal.name}`,
    }[kind],
    te = value7 === `both` ? [...members] : [value7],
    [ne, re] = useState(() =>
      Object.fromEntries(te.map((item) => [item, `salary`])),
    );
  function value8() {
    if (value6 === null || !result)
      return selectedItem2(`Digite um valor válido`);
    if (kind !== `deposit` && !isValidInstallment(balance, value6))
      return selectedItem2(`Valor maior que o saldo da meta`);
    let value9 = null;
    if (kind === `spend`) {
      value9 = create(`expenses`, {
        amountCents: value6,
        description: name.trim() || goal.name,
        categoryId: DAILY_CATEGORY_ID,
        spentBy: goal.owner === `both` ? state.me : goal.owner,
        kind: goal.owner === `both` ? `household` : `personal`,
        shares: result,
        date: value,
        month: value2,
        fundedByGoal: goal.id,
      }).id;
    }
    create(`goalMovements`, {
      goalId: goal.id,
      kind: kind,
      amountCents: value6,
      shares: result,
      sources: kind === `spend` ? null : ne,
      date: value,
      month: value2,
      expenseId: value9,
    });
    onClose();
  }
  let ie =
    result && kind === `deposit`
      ? result
      : result && kind === `return`
        ? Object.fromEntries(
            Object.entries(result).map(([item, item2]) => [item, -item2]),
          )
        : null;
  return (
    <Modal title={ee} onClose={onClose}>
      <p className="text-sm mb-3">
        {`Saldo da meta: `}
        <Money cents={balance} />
      </p>
      <Field label="Valor" error={selectedItem}>
        <input
          className="field num text-2xl"
          inputMode="decimal"
          placeholder="0,00"
          autoFocus
          value={value4}
          onChange={(event) => {
            value5(event.target.value);
            return selectedItem2(null);
          }}
        />
      </Field>
      {kind === `spend` && (
        <Field label="O que comprou">
          <input
            className="field"
            value={name}
            onChange={(event) => name2(event.target.value)}
          />
        </Field>
      )}
      {kind !== `spend` && (
        <div className="mb-3">
          <span className="label block mb-1">
            {kind === `deposit` ? `Sai de` : `Volta para`}
          </span>
          {te.map((item) => (
            <div key={item} className="flex items-center gap-2 mb-1">
              {members.length > 1 && (
                <span className="w-16 shrink-0">
                  <MemberTag uid={item} />
                </span>
              )}
              <div className="flex-1">
                <SegmentedControl
                  label={`Centro de custo de ${state.household.memberNames[item]}`}
                  value={ne[item] ?? `salary`}
                  onChange={(item2) =>
                    re((item3) => ({
                      ...item3,
                      [item]: item2,
                    }))
                  }
                  options={[
                    {
                      value: `salary`,
                      label: `Salário`,
                    },
                    {
                      value: `freelance`,
                      label: `Freela`,
                    },
                  ]}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      {ie && (
        <LeftoverForecast
          rows={value3.preview(ie)}
          monthName={monthLabel(value2)}
        />
      )}
      {kind === `spend` && (
        <p className="text-xs mb-3">
          O gasto é pago pela meta: não desconta do caixa nem da semana, porque
          o dinheiro já foi separado.
        </p>
      )}
      {month !== value2 && (
        <p className="text-xs mb-3">
          {`Movimento lançado em `}
          {monthLabel(value2)}
          {` (mês atual).`}
        </p>
      )}
      <button className="btn btn-ink w-full" onClick={value8}>
        Confirmar
      </button>
    </Modal>
  );
}
