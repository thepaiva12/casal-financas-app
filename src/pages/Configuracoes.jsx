import { signOut } from "firebase/auth";
import {
  Car as CarIcon,
  Calendar as CalendarIcon,
  Check as CheckIcon,
  Church as ChurchIcon,
  CircleCheck as CircleCheckIcon,
  Cloud as CloudIcon,
  CreditCard as CreditCardIcon,
  Download as DownloadIcon,
  Gift as GiftIcon,
  HeartPulse as HeartPulseIcon,
  Home as HomeIcon,
  Info as InfoIcon,
  Landmark as LandmarkIcon,
  Layers as LayersIcon,
  LogOut as LogOutIcon,
  Palette as PaletteIcon,
  PieChart as PieChartIcon,
  Pencil as PencilIcon,
  Plug as PlugIcon,
  Plus as PlusIcon,
  Refrigerator as RefrigeratorIcon,
  Repeat as RepeatIcon,
  Shield as ShieldIcon,
  Shirt as ShirtIcon,
  ShoppingCart as ShoppingCartIcon,
  Tag as TagIcon,
  Trash as TrashIcon,
  TrendingUp as TrendingUpIcon,
  UserRound as UserRoundIcon,
  Users as UsersIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { MemberTag, Modal, SegmentedControl } from "../components/ui";
import {
  EDITABLE_GROUPS,
  GROUP_LABELS,
  GROUP_ORDER,
} from "../lib/categorias";
import { MEMBER_COLORS, memberColor } from "../lib/cores";
import { exitDemo, isDemoMode } from "../lib/demo";
import { formatMoney } from "../lib/dinheiro";
import { createInvite } from "../lib/firestore";
import { DEFAULT_PREFS } from "../store/padroes";
import { useMemberName, useStore } from "../store/store";
const CATEGORY_ICONS = {
  calendar: CalendarIcon,
  car: CarIcon,
  church: ChurchIcon,
  "credit-card": CreditCardIcon,
  gift: GiftIcon,
  "heart-pulse": HeartPulseIcon,
  home: HomeIcon,
  landmark: LandmarkIcon,
  plug: PlugIcon,
  refrigerator: RefrigeratorIcon,
  repeat: RepeatIcon,
  shield: ShieldIcon,
  shirt: ShirtIcon,
  "shopping-cart": ShoppingCartIcon,
  "trending-up": TrendingUpIcon,
};

// Cartão da tela de Configurações: ícone, título, subtítulo e conteúdo
function SettingsCard({ icon: Icon, title, subtitle, tour, className = ``, children }) {
  return (
    <section data-tour={tour} className={`box p-5 ${className}`}>
      <div className={`flex items-start gap-3 ${children ? `mb-4` : ``}`}>
        <span className="size-11 shrink-0 rounded-xl grid place-items-center bg-[var(--navy)]/8 text-[var(--navy-2)]">
          <Icon size={20} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2 className="font-bold leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-ink/55 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function CategoriesSettings() {
  let { state, create } = useStore(),
    [nome, setNome] = useState(``),
    [grupo, setGrupo] = useState(`essential`),
    [erro, setErro] = useState(null),
    [soAtivas, setSoAtivas] = useState(false),
    items = state.categories
      .filter((item) => item.id !== `cat-dia-a-dia` && !item.deletedAt)
      .sort(
        (x, y) =>
          GROUP_ORDER.indexOf(x.group ?? `essential`) -
            GROUP_ORDER.indexOf(y.group ?? `essential`) ||
          x.name.localeCompare(y.name),
      ),
    visiveis = items.filter((item) => !soAtivas || !item.archived);
  function adicionar() {
    let limpo = nome.trim();
    if (!limpo) return setErro(`Dê um nome`);
    if (
      items.some(
        (item) =>
          item.name.toLowerCase() === limpo.toLowerCase() && !item.archived,
      )
    )
      return setErro(`Já existe uma categoria com esse nome`);
    create(`categories`, {
      name: limpo,
      icon: `tag`,
      group: grupo,
      archived: false,
    });
    setNome(``);
    setErro(null);
  }
  return (
    <SettingsCard
      tour="config-categorias"
      icon={LayersIcon}
      title="Categorias das contas"
      subtitle="Defina quais categorias entram no controle financeiro."
    >
      <div className="rounded-2xl border border-line divide-y divide-line overflow-hidden">
        {visiveis.map((item) => (
          <CategoryRow key={item.id} cat={item} />
        ))}
        {visiveis.length === 0 && (
          <p className="p-4 text-sm text-ink/55">Nenhuma categoria.</p>
        )}
      </div>
      <div className="border-t border-line mt-5 pt-4">
        <p className="label mb-2">Nova categoria</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="field flex-1 min-w-0"
            placeholder="Nome da categoria"
            value={nome}
            onChange={(event) => {
              setNome(event.target.value);
              setErro(null);
            }}
            onKeyDown={(event) => event.key === `Enter` && adicionar()}
          />
          <select
            className="field sm:w-48"
            value={grupo}
            onChange={(event) => setGrupo(event.target.value)}
            aria-label="Grupo"
          >
            {EDITABLE_GROUPS.map((item) => (
              <option key={item} value={item}>
                {GROUP_LABELS[item]}
              </option>
            ))}
          </select>
          <button
            className="btn btn-ink flex items-center justify-center gap-1.5"
            onClick={adicionar}
          >
            <PlusIcon size={16} strokeWidth={2.5} />
            Adicionar
          </button>
        </div>
        {erro && (
          <p className="text-sm font-bold mt-2">
            {`! `}
            {erro}
          </p>
        )}
        <label className="flex items-center gap-2 text-sm mt-4">
          <input
            type="checkbox"
            className="size-4 accent-[var(--navy-2)]"
            checked={soAtivas}
            onChange={(event) => setSoAtivas(event.target.checked)}
          />
          Mostrar apenas categorias ativas
        </label>
      </div>
    </SettingsCard>
  );
}
export function CategoryRow({ cat }) {
  let { update } = useStore(),
    [editando, setEditando] = useState(false),
    [name, setName] = useState(cat.name),
    Icon = CATEGORY_ICONS[cat.icon] ?? TagIcon,
    salvar = () => {
      if (name.trim() && name.trim() !== cat.name) {
        update(`categories`, cat.id, {
          name: name.trim(),
        });
      }
      setEditando(false);
    };
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-sm ${cat.archived ? `opacity-50` : ``}`}
    >
      <Icon size={18} strokeWidth={1.75} className="shrink-0 text-ink/60" />
      {editando ? (
        <input
          className="field flex-1 min-w-[8rem] py-1"
          value={name}
          autoFocus
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(item) => item.key === `Enter` && salvar()}
          aria-label="Nome da categoria"
        />
      ) : (
        <span className="flex-1 min-w-[8rem] truncate font-medium">
          {cat.name}
        </span>
      )}
      <span className="ml-auto flex items-center gap-2 sm:gap-3">
        <select
          className="field w-36 sm:w-44 py-1 text-xs"
          value={cat.group ?? `essential`}
          onChange={(event) =>
            update(`categories`, cat.id, {
              group: event.target.value,
            })
          }
          aria-label={`Grupo de ${cat.name}`}
        >
          {EDITABLE_GROUPS.map((item) => (
            <option key={item} value={item}>
              {GROUP_LABELS[item]}
            </option>
          ))}
        </select>
        <button
          className="p-1.5 rounded-lg hover:bg-white/70 text-ink/60"
          aria-label={editando ? `Salvar nome` : `Renomear ${cat.name}`}
          onClick={() => (editando ? salvar() : setEditando(true))}
        >
          {editando ? (
            <CheckIcon size={16} strokeWidth={2.5} />
          ) : (
            <PencilIcon size={16} strokeWidth={2} />
          )}
        </button>
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-[var(--navy-2)]"
          checked={!cat.archived}
          onChange={() =>
            update(`categories`, cat.id, {
              archived: !cat.archived,
            })
          }
          aria-label={
            cat.archived ? `Ativar ${cat.name}` : `Desativar ${cat.name}`
          }
        />
      </span>
    </div>
  );
}
export function downloadFile(item, item2, item3) {
  let value = URL.createObjectURL(
      new Blob([item2], {
        type: item3,
      }),
    ),
    value2 = document.createElement(`a`);
  value2.href = value;
  value2.download = item;
  value2.click();
  setTimeout(() => URL.revokeObjectURL(value), 1e3);
}
export const csvCell = (item) => `"${String(item ?? ``).replace(/"/g, `""`)}"`;
export function ExportData() {
  let { state, extras } = useStore(),
    value = useMemberName(),
    [isOpen, isOpen2] = useState(false),
    value2 = new Date().toISOString().slice(0, 10),
    value3 = (item) =>
      state.categories.find((item2) => item2.id === item)?.name ?? ``;
  function value4() {
    let { me, prefs, ...value6 } = state;
    downloadFile(
      `casal-financas-${value2}.json`,
      JSON.stringify(
        {
          exportadoEm: new Date().toISOString(),
          preferencias: prefs,
          ...value6,
        },
        null,
        2,
      ),
      `application/json`,
    );
  }
  function value5() {
    let items = [
        [
          `Tipo`,
          `Mês`,
          `Data`,
          `Descrição`,
          `Categoria`,
          `Pessoa`,
          `Valor`,
          `Status`,
        ],
      ],
      value6 = (item) => item.filter((item2) => !item2.deletedAt);
    for (let item of value6(state.incomes))
      items.push([
        item.kind === `salary` ? `Entrada (salário)` : `Entrada (freela)`,
        item.month,
        item.date,
        item.description,
        ``,
        value(item.uid),
        formatMoney(item.amountCents),
        ``,
      ]);
    for (let month of value6(state.billOccurrences))
      items.push([
        `Conta`,
        month.month,
        month.dueDate,
        month.name,
        value3(month.categoryId),
        value(month.payer),
        formatMoney(month.amountCents),
        month.status === `paid` ? `paga` : `a pagar`,
      ]);
    for (let month of value6(state.expenses))
      items.push([
        `Gasto`,
        month.month,
        month.date,
        month.description,
        value3(month.categoryId),
        value(month.spentBy),
        formatMoney(month.amountCents),
        month.kind === `household` ? `da casa` : `pessoal`,
      ]);
    for (let item of value6(state.goalMovements))
      items.push([
        `Meta (${
          {
            deposit: `guardar`,
            spend: `usar`,
            return: `devolver`,
          }[item.kind]
        })`,
        item.month,
        item.date,
        state.goals.find((item2) => item2.id === item.goalId)?.name ?? ``,
        ``,
        ``,
        formatMoney(item.amountCents),
        ``,
      ]);
    downloadFile(
      `casal-financas-${value2}.csv`,
      `﻿` +
        items.map((item) => item.map(csvCell).join(`;`)).join(`
`),
      `text/csv`,
    );
  }
  return (
    <SettingsCard
      tour="config-dados"
      icon={CloudIcon}
      title="Backup e dados (LGPD)"
      subtitle="Baixe uma cópia de tudo ou exclua sua conta."
    >
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sm flex items-center gap-1.5" onClick={value5}>
          <DownloadIcon size={14} strokeWidth={2.5} />
          Planilha (CSV)
        </button>
        <button className="btn btn-sm flex items-center gap-1.5" onClick={value4}>
          <DownloadIcon size={14} strokeWidth={2.5} />
          Tudo (JSON)
        </button>
        {extras.deleteAccount && (
          <button
            className="btn btn-sm flex items-center gap-1.5"
            onClick={() => isOpen2(true)}
          >
            <TrashIcon size={14} strokeWidth={2.5} />
            Excluir minha conta
          </button>
        )}
      </div>
      {isOpen && extras.deleteAccount && (
        <DeleteAccountDialog
          run={extras.deleteAccount}
          solo={state.household.memberIds.length === 1}
          onClose={() => isOpen2(false)}
        />
      )}
    </SettingsCard>
  );
}
export function DeleteAccountDialog({ run, solo, onClose }) {
  let [value, value2] = useState(``),
    [isOpen, isOpen2] = useState(false),
    [selectedItem, selectedItem2] = useState(null);
  async function value3() {
    isOpen2(true);
    selectedItem2(null);
    try {
      await run();
    } catch (value4) {
      selectedItem2(
        value4 instanceof Error
          ? value4.message
          : `Não deu para excluir. Tente de novo.`,
      );
      isOpen2(false);
    }
  }
  return (
    <Modal title="Excluir minha conta" onClose={onClose}>
      {solo ? (
        <p className="text-sm mb-3">
          {`Você usa sozinho(a): `}
          <b>o lar e todos os lançamentos serão apagados de vez</b>, sem
          lixeira. Baixe seus dados antes, se quiser guardar.
        </p>
      ) : (
        <p className="text-sm mb-3">
          {`Você sai do lar e sua conta é apagada. `}
          <b>Os lançamentos do casal continuam</b>
          {` para a outra pessoa (com seu nome no histórico). Baixe seus dados antes, se quiser guardar.`}
        </p>
      )}
      <label className="block mb-3">
        <span className="label block mb-1">Para confirmar, digite EXCLUIR</span>
        <input
          className="field"
          value={value}
          onChange={(event) => value2(event.target.value)}
        />
      </label>
      {selectedItem && (
        <p className="danger p-2 text-sm font-bold mb-3">
          {`! `}
          {selectedItem}
        </p>
      )}
      <button
        className="btn btn-ink w-full"
        disabled={value.trim().toUpperCase() !== `EXCLUIR` || isOpen}
        onClick={value3}
      >
        {isOpen ? `Excluindo…` : `Excluir de vez`}
      </button>
    </Modal>
  );
}
export function HouseholdSwitcher() {
  let { state, extras } = useStore(),
    [selectedItem, selectedItem2] = useState(null),
    [isOpen, isOpen2] = useState(false);
  useEffect(() => {
    extras
      .listHouseholds?.()
      .then(selectedItem2)
      .catch(() => selectedItem2([]));
  }, [extras]);
  return !selectedItem || selectedItem.length < 2 ? null : (
    <div className="border-t border-line mt-3 pt-3">
      <p className="label mb-1">Seus lares</p>
      <p className="text-xs mb-2">
        Você faz parte de mais de um lar. Escolha qual abrir:
      </p>
      <div className="space-y-1">
        {selectedItem.map((item) => (
          <button
            key={item.id}
            disabled={isOpen || item.id === state.household.id}
            className={`btn btn-sm w-full text-left ${item.id === state.household.id ? `btn-ink` : ``}`}
            onClick={async () => {
              isOpen2(true);
              await extras.switchHousehold?.(item.id);
              isOpen2(false);
            }}
          >
            {item.id === state.household.id ? `✓ ` : ``}
            {item.name}
            {` `}
            <span className="font-normal normal-case">
              {`· `}
              {Object.values(item.memberNames ?? {}).join(` e `)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
function HouseholdName() {
  let { state, setHouseholdName } = useStore(),
    [nome, setNome] = useState(state.household.name ?? ``);
  useEffect(() => setNome(state.household.name ?? ``), [state.household.name]);
  const salvar = () => {
    const limpo = nome.trim().slice(0, 60);
    if (limpo && limpo !== state.household.name) setHouseholdName(limpo);
    else setNome(state.household.name ?? ``);
  };
  return (
    <label className="block mb-4">
      <span className="label block mb-1">Nome do lar</span>
      <input
        className="field"
        value={nome}
        maxLength={60}
        onChange={(event) => setNome(event.target.value)}
        onBlur={salvar}
        onKeyDown={(event) => event.key === `Enter` && event.currentTarget.blur()}
      />
    </label>
  );
}
export function SettingsPage() {
  let { state, members, setMyColor, setPrefs, extras } = useStore(),
    value = Math.max(0, members.indexOf(state.me)),
    item = memberColor(state.household.memberColors, state.me, value),
    [convidando, setConvidando] = useState(false);
  return (
    <div>
      <header className="mb-6" data-tour="titulo">
        <p className="text-xs font-semibold text-[var(--navy-2)] mb-1">
          Configurações
        </p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
          Personalize sua experiência
        </h1>
        <p className="text-sm text-ink/60 mt-1">
          Ajuste o lar, a aparência, as categorias e os seus dados.
        </p>
      </header>
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          <SettingsCard
            icon={UsersIcon}
            title="Perfil do lar"
            subtitle={
              members.length === 1
                ? `Use sozinho(a) ou convide o seu par.`
                : `Identificação do lar de vocês.`
            }
          >
            <HouseholdName />
            <p className="label mb-2">Membros</p>
            <div className="flex flex-wrap items-center gap-2">
              {members.map((item2) => (
                <MemberTag key={item2} uid={item2} />
              ))}
              {members.length === 1 && extras.createInvite && !convidando && (
                <button
                  className="btn btn-sm flex items-center gap-1"
                  onClick={() => setConvidando(true)}
                >
                  <PlusIcon size={14} strokeWidth={2.5} />
                  Adicionar
                </button>
              )}
            </div>
            {members.length === 1 && extras.createInvite && convidando && (
              <InvitePartner create={extras.createInvite} />
            )}
            <HouseholdSwitcher />
          </SettingsCard>

          <SettingsCard
            tour="config-cor"
            icon={PaletteIcon}
            title="Aparência"
            subtitle="Sua cor muda o app inteiro para você e pinta a sua etiqueta."
          >
            <div
              role="radiogroup"
              aria-label="Sua cor"
              className="grid grid-cols-2 gap-3"
            >
              {MEMBER_COLORS.map((item2) => {
                const on = item.key === item2.key;
                return (
                  <button
                    key={item2.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMyColor(item2.key)}
                    className={`relative box !rounded-2xl p-4 flex items-center gap-3 text-left transition ${on ? `ring-2 ring-[var(--navy-2)]` : `opacity-80 hover:opacity-100`}`}
                  >
                    <span
                      className="size-9 shrink-0 rounded-full shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${item2.hex}, ${item2.hex}aa)`,
                      }}
                    />
                    <span className="font-semibold">{item2.name}</span>
                    {on && (
                      <CircleCheckIcon
                        size={20}
                        strokeWidth={2.25}
                        className="absolute top-2 right-2 text-[var(--navy-2)]"
                        aria-label="em uso"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </SettingsCard>

          {extras.mode === `live` && (
            <SettingsCard
              icon={UserRoundIcon}
              title="Conta"
              subtitle={
                members.length === 1
                  ? `Seus dados ficam no Firebase e sincronizam em todos os seus aparelhos.`
                  : `Seus dados ficam no Firebase de vocês e sincronizam nos dois celulares.`
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm flex items-center gap-2">
                  Conectado como <MemberTag uid={state.me} />
                </p>
                <button
                  className="btn btn-sm flex items-center gap-1.5"
                  onClick={extras.signOut}
                >
                  <LogOutIcon size={14} strokeWidth={2.5} />
                  Sair
                </button>
              </div>
            </SettingsCard>
          )}
          {extras.mode === `demo` && (
            <SettingsCard
              icon={UserRoundIcon}
              title={isDemoMode() ? `Modo de teste` : `Modo demonstração`}
              subtitle="Os dados ficam só neste navegador."
            >
              <p className="text-sm mb-3 flex items-center gap-2">
                Usando como <MemberTag uid={state.me} />
              </p>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-sm" onClick={extras.switchUser}>
                  {`Usar como `}
                  {
                    state.household.memberNames[
                      members.find((item2) => item2 !== state.me)
                    ]
                  }
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    confirm(`Apagar tudo e voltar aos dados de exemplo?`) &&
                    extras.resetDemo?.()
                  }
                >
                  Restaurar dados de exemplo
                </button>
                {isDemoMode() && (
                  <button className="btn btn-sm btn-ink" onClick={exitDemo}>
                    Sair do modo de teste
                  </button>
                )}
              </div>
            </SettingsCard>
          )}

          <SettingsCard
            icon={PieChartIcon}
            title="Regra do orçamento"
            subtitle="Como o Painel e a Análise avaliam o uso das entradas do mês."
          >
            <SegmentedControl
              label="Regra do orçamento"
              value={
                [`503020`, `50202010`].includes(state.prefs?.budgetRule)
                  ? state.prefs.budgetRule
                  : DEFAULT_PREFS.budgetRule
              }
              onChange={(v) => setPrefs({ budgetRule: v })}
              options={[
                { value: `50202010`, label: `50/20/20/10` },
                { value: `503020`, label: `50/30/20` },
              ]}
            />
            <p className="text-xs text-ink/60 mt-2">
              {(state.prefs?.budgetRule ?? DEFAULT_PREFS.budgetRule) === `503020`
                ? `Necessidades até 50%, desejos até 30% e futuro (investimento, dízimos e metas) pelo menos 20%.`
                : `Necessidades até 50%, desejos até 20%, futuro pelo menos 20% e dízimos e ofertas 10%.`}
            </p>
          </SettingsCard>

          <ExportData />

          <SettingsCard
            icon={InfoIcon}
            title="Sobre"
            subtitle="Casal Finanças · versão 1.0 · código aberto (AGPL-3.0) · desenvolvido por Genesis Tech Labs"
          />
        </div>
        <div className="min-w-0">
          <CategoriesSettings />
        </div>
      </div>
    </div>
  );
}
export function InvitePartner({ create }) {
  let [selectedItem, selectedItem2] = useState(null),
    [selectedItem3, selectedItem4] = useState(null),
    value = selectedItem ? `${location.origin}/?convite=${selectedItem}` : ``;
  async function value2() {
    selectedItem4(null);
    try {
      selectedItem2(await create());
    } catch {
      selectedItem4(`Não deu para gerar o código. Tente de novo.`);
    }
  }
  async function value3() {
    let value4 = `Entra no nosso lar no Casal Finanças: ${value}`;
    if (navigator.share) {
      await navigator
        .share({
          title: `Casal Finanças`,
          text: value4,
          url: value,
        })
        .catch(() => {});
    } else {
      await navigator.clipboard.writeText(value4);
    }
  }
  return (
    <div className="mt-3">
      <p className="text-sm mb-2">
        Você está usando sozinho(a). Quer dividir com seu parceiro(a)?
      </p>
      {!selectedItem && (
        <button className="btn btn-sm btn-ink" onClick={value2}>
          Convidar parceiro(a)
        </button>
      )}
      {selectedItem && (
        <>
          <p className="label mb-1">Código (vale 48 horas, uso único)</p>
          <p className="num text-2xl box p-2 text-center mb-2 select-all">
            {selectedItem}
          </p>
          <button className="btn btn-sm btn-ink" onClick={value3}>
            Compartilhar link
          </button>
          <p className="text-xs mt-2">
            Quando ele(a) entrar, tudo o que você já lançou continua aqui e
            passa a aparecer para os dois.
          </p>
        </>
      )}
      {selectedItem3 && (
        <p className="text-sm font-bold mt-2">
          {`! `}
          {selectedItem3}
        </p>
      )}
    </div>
  );
}
