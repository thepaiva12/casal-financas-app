import {
  Calendar as CalendarIcon,
  Layers as LayersIcon,
  Pencil as PencilIcon,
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
} from "../lib/calculos";
import {
  addMonths,
  currentMonth,
  monthLabel,
  monthsBetween,
  monthOf,
  today,
} from "../lib/datas";
import { parseMoney } from "../lib/dinheiro";
import { computeShares } from "../lib/divisao";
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
        className="transition-[stroke-dashoffset] duration-500"
      />
    </svg>
  );
}

function ResumoItem({ icon: Icon, label, cents, dark = false }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
      <span
        className={`size-10 sm:size-11 shrink-0 rounded-2xl grid place-items-center ${dark ? `bg-white/12 border border-white/15 text-white` : `bg-[var(--sky)] text-[var(--navy-2)]`}`}
      >
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span className={`block text-xs font-semibold ${dark ? `text-white/75` : `text-ink/70`}`}>{label}</span>
        <Money cents={cents} className="text-[15px] min-[400px]:text-base sm:text-xl font-bold whitespace-nowrap" />
      </span>
    </div>
  );
}

// Grava "quanto já tenho guardado": registra só a diferença para o saldo atual
export function useSetSaved() {
  const { state, members, create } = useStore(),
    mes = monthOf(today()),
    dados = useMonthData(mes);
  return (goal, novo, saldoAtual) => {
    const diff = novo - saldoAtual;
    if (!diff) return;
    const valor = Math.abs(diff),
      quem = goal.owner === `both` ? `both` : goal.owner;
    create(`goalMovements`, {
      goalId: goal.id,
      kind: diff > 0 ? `deposit` : `return`,
      amountCents: valor,
      shares: computeShares(valor, quem, goal.split, members, dados.incomes),
      sources: null,
      date: today(),
      month: mes,
      expenseId: null,
    });
  };
}

const pctDe = (v, alvo) => (alvo > 0 ? Math.min(100, Math.round((Math.max(v, 0) / alvo) * 100)) : 0);

export function GoalsPage() {
  let { state, members } = useStore(),
    [value, value2] = useState(`all`),
    [isOpen, isOpen2] = useState(false),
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
        className="mb-4 rounded-[var(--radius)] overflow-hidden shadow-[var(--shadow)] lg:grid lg:grid-cols-[1.1fr_1fr]"
      >
        {/* parte escura: objetivo e guardado */}
        <div className="relative overflow-hidden bg-[var(--navy)] text-white p-4 sm:p-5 grid grid-cols-2 gap-3 items-center">
          <span
            aria-hidden="true"
            className="absolute -right-12 -top-16 size-56 rounded-full opacity-40 blur-2xl"
            style={{ background: `radial-gradient(circle, var(--navy-2), transparent 70%)` }}
          />
          <span className="relative">
            <ResumoItem icon={TargetIcon} label="Objetivo total" cents={alvo} dark />
          </span>
          <span className="relative">
            <ResumoItem icon={LayersIcon} label="Guardado" cents={guardado} dark />
          </span>
        </div>
        {/* parte clara: falta e progresso */}
        <div className="box-strong !rounded-none !border-0 p-4 sm:p-5 flex items-center justify-between gap-3">
          <ResumoItem icon={WalletIcon} label="Falta" cents={falta} />
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="relative grid place-items-center">
              <ProgressRing pct={pct} size={58} />
              <span className="absolute text-sm font-bold num">{pct}%</span>
            </span>
            <span>
              <span className="block text-xs font-semibold text-ink/70">Progresso geral</span>
              <span className="text-sm font-bold">
                {`${items.length} ${items.length === 1 ? `meta` : `metas`}`}
              </span>
            </span>
          </div>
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
              <span className="text-xs font-semibold text-ink/70">Casal</span>
              <Money cents={members.reduce((t, m) => t + value5(m), 0)} />
            </span>
          )}
        </div>
      </div>

      <div data-tour="metas-lista" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
              className="box-strong p-4 flex text-left w-full transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-[var(--navy-2)]"
            >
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
    </div>
  );
}

// Janela da meta: progresso, números, prazo e ações
function GoalDetailDialog({ goal, balance, onClose, onEdit }) {
  const { state, remove } = useStore(),
    setSaved = useSetSaved(),
    [erro, setErro] = useState(null),
    [salvo, setSalvo] = useState(false),
    [valor, setValor] = useState(centsToField(Math.max(balance, 0))),
    mes = currentMonth(),
    falta = Math.max(goal.targetCents - Math.max(balance, 0), 0),
    p = pctDe(balance, goal.targetCents),
    status = goalStatus(goal.targetCents, balance, goal.startMonth, mes, goal.targetMonth),
    plano = goal.targetMonth ? goalPlan(goal.targetCents, balance, mes, goal.targetMonth) : null;
  function salvarGuardado() {
    const v = valor.trim() === `` || /^0+(,0*)?$/.test(valor.trim()) ? 0 : parseMoney(valor);
    if (v === null) return setErro(`Digite o valor guardado, como 450,00`);
    setErro(null);
    setSaved(goal, v, balance);
    setSalvo(true);
  }
  function excluir() {
    if (!confirm(`Excluir a meta “${goal.name}”? Ela vai para a Lixeira.`)) return;
    excluirMeta(remove, goal, state.goalMovements);
    onClose();
  }
  const Num = ({ icon: Icon, label, children }) => (
    <div className="flex items-center gap-3">
      <span className="size-9 shrink-0 rounded-xl grid place-items-center bg-[var(--sky)] text-[var(--navy-2)]">
        <Icon size={18} strokeWidth={2} />
      </span>
      <span>
        <span className="block text-xs text-ink/70">{label}</span>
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
      <div className="box p-3 mb-3">
        <label className="label block mb-1" htmlFor={`guardado-${goal.id}`}>
          Quanto já tenho guardado
        </label>
        <div className="flex gap-2">
          <input
            id={`guardado-${goal.id}`}
            className="field num flex-1"
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => {
              setValor(e.target.value);
              setErro(null);
              setSalvo(false);
            }}
            onKeyDown={(e) => e.key === `Enter` && salvarGuardado()}
          />
          <button className="btn btn-ink" onClick={salvarGuardado}>
            {salvo ? `Salvo ✓` : `Salvar`}
          </button>
        </div>
      </div>
      <div className="flex gap-2">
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
// Excluir meta: o saldo dela vai junto para a Lixeira (volta se restaurar)
export function excluirMeta(remove, goal, movimentos) {
  remove(`goals`, goal.id);
  for (const m of movimentos) if (m.goalId === goal.id && !m.deletedAt) remove(`goalMovements`, m.id);
}

// valor em centavos no formato do campo (1234,56)
const centsToField = (c) => (c / 100).toFixed(2).replace(`.`, `,`);

export function NewGoalDialog({ onClose, goal = null, balance = 0 }) {
  let { state, members, create, update, remove } = useStore(),
    setSaved = useSetSaved(),
    [guardadoTxt, setGuardadoTxt] = useState(goal ? centsToField(Math.max(balance, 0)) : ``),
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
    const t = guardadoTxt.trim(),
      guardado = t === `` || /^0+(,0*)?$/.test(t) ? 0 : parseMoney(t);
    if (guardado === null) return selectedItem2(`Valor guardado inválido, como 450,00`);
    if (goal) {
      update(`goals`, goal.id, dados);
      setSaved({ ...goal, ...dados }, guardado, balance);
    } else {
      const nova = create(`goals`, {
        ...dados,
        icon: null,
        startMonth: value2,
        status: `active`,
      });
      if (guardado > 0 && nova?.id) setSaved({ id: nova.id, ...dados }, guardado, 0);
    }
    onClose();
  }
  function excluir() {
    if (!confirm(`Excluir a meta “${goal.name}”? Ela vai para a Lixeira.`)) return;
    excluirMeta(remove, goal, state.goalMovements);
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
      <Field label="Quanto já tenho guardado">
        <input
          className="field num"
          inputMode="decimal"
          placeholder="0,00"
          value={guardadoTxt}
          onChange={(event) => setGuardadoTxt(event.target.value)}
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
