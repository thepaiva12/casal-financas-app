import {
  Activity as ActivityIcon,
  PanelLeftClose as PanelLeftCloseIcon,
  PanelLeftOpen as PanelLeftOpenIcon,
  ArrowDownLeft as ArrowDownLeftIcon,
  ChartColumn as ChartColumnIcon,
  CreditCard as CreditCardIcon,
  FileText as FileTextIcon,
  LayoutDashboard as LayoutDashboardIcon,
  GraduationCap as GraduationCapIcon,
  Menu as MenuIcon,
  LogOut as LogOutIcon,
  House as HouseIcon,
  PiggyBank as PiggyBankIcon,
  Plus as PlusIcon,
  Receipt as ReceiptIcon,
  Settings as SettingsIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { QuickSearch } from "./components/BuscaRapida";
import { ConnectionBanner } from "./components/StatusConexao";
import { OPEN_TUTORIAL, Tutorial } from "./components/Tutorial";
import { Assinatura, Modal, MonthPicker } from "./components/ui";
import { NoticesBell } from "./features/avisos";
import { ExpenseForm, ExpensesPage } from "./pages/Gastos";
import { DashboardPage } from "./pages/Painel";
import { OPEN_NEW_EXPENSE } from "./lib/celular";
import { MonthProvider } from "./store/mes";
import { StoreProvider } from "./store/StoreProvider";
import { useStore } from "./store/store";

// Telas carregadas só quando abertas (o app abre mais rápido no celular).
// Painel e Gastos ficam no pacote principal: são a tela inicial e o "+ Gasto".
function lazyPage(load, name) {
  return lazy(() => load().then((m) => ({ default: m[name] })));
}

const AnalysisPage = lazyPage(() => import("./pages/Analise"), "AnalysisPage");
const ActivityPage = lazyPage(
  () => import("./pages/Atividade"),
  "ActivityPage",
);
const SettingsPage = lazyPage(
  () => import("./pages/Configuracoes"),
  "SettingsPage",
);
const BillsPage = lazyPage(() => import("./pages/Contas"), "BillsPage");
const IncomesPage = lazyPage(() => import("./pages/Entradas"), "IncomesPage");
const TrashPage = lazyPage(() => import("./pages/Lixeira"), "TrashPage");
const GoalsPage = lazyPage(() => import("./pages/Metas"), "GoalsPage");
const CardsPage = lazyPage(() => import("./pages/Cartoes"), "CardsPage");
export const NAV_ITEMS = [
  {
    to: `/`,
    label: `Painel`,
    icon: LayoutDashboardIcon,
  },
  {
    to: `/contas`,
    label: `Contas`,
    icon: FileTextIcon,
  },
  {
    to: `/entradas`,
    label: `Entradas`,
    icon: ArrowDownLeftIcon,
  },
  {
    to: `/gastos`,
    label: `Gastos`,
    icon: ReceiptIcon,
  },
  {
    to: `/cartoes`,
    label: `Cartões`,
    icon: CreditCardIcon,
  },
  {
    to: `/metas`,
    label: `Metas`,
    icon: PiggyBankIcon,
  },
  {
    to: `/analise`,
    label: `Análise`,
    icon: ChartColumnIcon,
  },
  {
    to: `/atividade`,
    label: `Atividade`,
    icon: ActivityIcon,
  },
  {
    to: `/lixeira`,
    label: `Lixeira`,
    icon: TrashIcon,
  },
  {
    to: `/configuracoes`,
    label: `Configurações`,
    icon: SettingsIcon,
  },
];

export function App() {
  return (
    <StoreProvider>
      <MonthProvider>
        <BrowserRouter>
          <Layout />
        </BrowserRouter>
      </MonthProvider>
    </StoreProvider>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? `Bom dia` : h < 18 ? `Boa tarde` : `Boa noite`;
}

const MENU_KEY = `casal-financas-menu`;

// Foto da conta Google; sem foto (ou no modo de teste), o círculo com degradê
function Avatar({ src, name, className = `` }) {
  // guarda QUAL foto falhou: se a foto mudar, tenta de novo
  const [falhou, setFalhou] = useState(null);
  return src && falhou !== src ? (
    <img
      src={src}
      alt={name ? `Foto de ${name}` : ``}
      referrerPolicy="no-referrer"
      onError={() => setFalhou(src)}
      className={`rounded-full object-cover shadow-[var(--shadow-sm)] ring-2 ring-white/80 ${className}`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`inline-grid place-items-center rounded-full bg-gradient-to-br from-[var(--glow)] via-[var(--navy-2)] to-ink text-white text-sm font-bold shadow-[var(--shadow-sm)] ${className}`}
      title={name}
    >
      {(name ?? ``).trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function Layout() {
  const [maisAberto, setMaisAberto] = useState(false);
  const sozinho = useStore().members.length === 1;
  const { pathname } = useLocation();
  let { state, extras } = useStore(),
    [t, n] = useState(false),
    [collapsed, setCollapsed] = useState(() => {
      try {
        return localStorage.getItem(MENU_KEY) === `closed`;
      } catch {
        return false;
      }
    }),
    toggleMenu = () =>
      setCollapsed((c) => {
        try {
          localStorage.setItem(MENU_KEY, c ? `open` : `closed`);
        } catch {}
        return !c;
      }),
    myName = state.household.memberNames?.[state.me] ?? ``,
    leave = () => {
      if (confirm(`Sair da sua conta neste aparelho?`)) extras.signOut();
    },
    leaveLabel = `Sair da conta`,
    photo = extras?.photoURL,
    // rótulos somem deslizando quando o menu fecha
    hideWhenCollapsed = `overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out ${collapsed ? `max-w-0 opacity-0` : `max-w-48 opacity-100`}`,
    a = ({ isActive }) =>
      `flex items-center py-2.5 rounded-2xl font-semibold text-sm transition-[padding,gap,background-color,color] duration-300 ${collapsed ? `px-0 justify-center gap-0` : `px-3.5 gap-3`} ${isActive ? `selected` : `text-ink/70 hover:bg-white/70 hover:text-ink`}`,
    mobileLink = ({ isActive }) =>
      `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-semibold text-sm transition-colors ${isActive ? `selected` : `text-ink/70 hover:bg-white/70 hover:text-ink`}`;
  // "Lançar gasto" da tela inicial do celular abre o mesmo formulário
  useEffect(() => {
    const abrir = () => n(true);
    window.addEventListener(OPEN_NEW_EXPENSE, abrir);
    return () => window.removeEventListener(OPEN_NEW_EXPENSE, abrir);
  }, []);
  return (
    <div
      className="min-h-dvh md:grid md:transition-[grid-template-columns] md:duration-300 md:ease-out"
      style={{ gridTemplateColumns: collapsed ? `104px minmax(0,1fr)` : `312px minmax(0,1fr)` }}
    >
      <aside className="hidden md:flex flex-col glass rounded-[28px] shadow-[var(--shadow)] m-4 mr-0 p-4 gap-1 sticky top-4 h-[calc(100dvh-2rem)]">
        <div
          className={`flex items-center transition-[gap,margin,padding] duration-300 ${collapsed ? `flex-col gap-1.5 mb-3` : `gap-1.5 px-1 mb-6`}`}
        >
          <Avatar src={photo} name={myName} className="size-10 shrink-0" />
          <span
            className={`min-w-0 ${hideWhenCollapsed} ${collapsed ? `flex-none h-0` : `flex-1`}`}
          >
            <span className="block text-xs md:text-[11px] font-semibold text-ink/65">
              Casal Finanças
            </span>
            <span className="block text-base font-bold leading-tight line-clamp-2 whitespace-normal">
              {state.household.name}
            </span>
          </span>
          <button
            onClick={leave}
            aria-label={leaveLabel}
            title={leaveLabel}
            className="size-8 shrink-0 rounded-xl grid place-items-center text-ink/65 hover:text-[var(--danger-fg)] hover:bg-[var(--danger-bg)] active:scale-95 transition-[color,background-color,transform]"
          >
            <LogOutIcon size={18} strokeWidth={1.75} />
          </button>
          <button
            onClick={toggleMenu}
            aria-label={collapsed ? `Abrir menu` : `Fechar menu`}
            aria-expanded={!collapsed}
            title={collapsed ? `Abrir menu` : `Fechar menu`}
            className="size-8 shrink-0 rounded-xl grid place-items-center text-ink/65 hover:text-ink hover:bg-white/80 active:scale-95 transition-[color,background-color,transform]"
          >
            {collapsed ? (
              <PanelLeftOpenIcon size={19} strokeWidth={1.75} />
            ) : (
              <PanelLeftCloseIcon size={19} strokeWidth={1.75} />
            )}
          </button>
        </div>
        <p
          className={`label px-3 overflow-hidden transition-[height,margin,opacity] duration-300 ${collapsed ? `h-0 mb-0 opacity-0` : `h-4 mb-1`}`}
        >
          Menu
        </p>
        <nav data-tour="menu" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === `/`}
              className={a}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} strokeWidth={2} className="shrink-0" />
              <span className={hideWhenCollapsed}>{label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            data-tour="menu-tutorial"
            className={a({ isActive: false })}
            onClick={() => window.dispatchEvent(new Event(OPEN_TUTORIAL))}
            title={collapsed ? `Tutorial` : undefined}
          >
            <GraduationCapIcon size={18} strokeWidth={2} className="shrink-0" />
            <span className={hideWhenCollapsed}>Tutorial</span>
          </button>
        </nav>
        <button
          data-tour="novo-gasto"
          className={`btn btn-ink mt-auto w-full py-3 transition-[padding,gap] duration-300 ${collapsed ? `!px-0 !gap-0` : ``}`}
          onClick={() => n(true)}
          aria-label="Novo gasto"
          title={collapsed ? `Novo gasto` : undefined}
        >
          <PlusIcon size={18} strokeWidth={3} className="shrink-0" />
          <span className={hideWhenCollapsed}>&nbsp;Gasto</span>
        </button>
        <Assinatura
          className={`text-center transition-[height,margin,opacity] duration-300 ${collapsed ? `h-0 opacity-0 overflow-hidden` : `mt-3`}`}
        />
      </aside>
      <div className="flex flex-col min-w-0">
        <header className="flex items-center justify-between gap-3 px-4 md:px-8 pt-3 md:pt-7 pb-1 md:pb-2">
          <span className="md:hidden">
            <Avatar src={photo} name={myName} className="size-9 shrink-0" />
          </span>
          <span className="hidden md:block min-w-0">
            <span className="block text-2xl font-bold tracking-tight truncate">
              {greeting()}, {myName}
            </span>
            <span className="block text-sm text-ink/70">
              {sozinho
                ? `Aqui está o resumo da sua vida financeira.`
                : `Aqui está o resumo da vida financeira de vocês.`}
            </span>
          </span>
          <span className="flex items-center gap-1.5 sm:gap-2">
            {/* no celular fica só o mês: sino e busca são da versão completa */}
            <span data-tour="avisos">
              <NoticesBell />
            </span>
            <QuickSearch pages={NAV_ITEMS} onNewExpense={() => n(true)} />
            <span data-tour="mes">
              <MonthPicker />
            </span>
          </span>
        </header>
        <ConnectionBanner />
        <main className="flex-1 px-4 md:px-8 pt-2 md:pt-6 pb-32 md:pb-10 max-w-[1600px] w-full mx-auto">
          <Suspense
            fallback={
              <p className="text-sm text-ink/65 py-10 text-center">
                Carregando…
              </p>
            }
          >
            <Routes>
              <Route
                path="/"
                element={<DashboardPage />}
              />
              <Route path="/contas" element={<BillsPage />} />
              <Route path="/entradas" element={<IncomesPage />} />
              <Route path="/gastos" element={<ExpensesPage />} />
              <Route path="/metas" element={<GoalsPage />} />
              <Route path="/cartoes" element={<CardsPage />} />
              <Route path="/analise" element={<AnalysisPage />} />
              <Route path="/atividade" element={<ActivityPage />} />
              <Route path="/lixeira" element={<TrashPage />} />
              <Route path="/configuracoes" element={<SettingsPage />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <nav
        data-tour="menu-mobile"
        className="md:hidden glass fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 rounded-[26px] shadow-[var(--shadow)] grid grid-cols-5 items-center z-40 px-1"
      >
        {[
          { to: `/`, label: `Início`, icon: HouseIcon },
          { to: `/contas`, label: `Contas`, icon: FileTextIcon },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === `/`}
            className={({ isActive }) =>
              `mx-1 flex flex-col items-center gap-0.5 py-2 rounded-2xl text-xs md:text-[11px] font-semibold transition-colors ${isActive ? `bg-[var(--sky)] text-[var(--navy-2)]` : `text-ink/65`}`
            }
          >
            <Icon size={20} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
        <button
          aria-label="Novo gasto"
          data-tour="novo-gasto-mobile"
          className="btn btn-ink mx-auto -mt-7 size-14 !p-0 ring-4 ring-white/70"
          onClick={() => n(true)}
        >
          <PlusIcon size={26} strokeWidth={3} />
        </button>
        <NavLink
          to="/gastos"
          className={({ isActive }) =>
            `mx-1 flex flex-col items-center gap-0.5 py-2 rounded-2xl text-xs md:text-[11px] font-semibold transition-colors ${isActive ? `bg-[var(--sky)] text-[var(--navy-2)]` : `text-ink/65`}`
          }
        >
          <ReceiptIcon size={20} strokeWidth={2} />
          Gastos
        </NavLink>
        <button
          type="button"
          data-tour="menu-mais"
          onClick={() => setMaisAberto(true)}
          className={`mx-1 flex flex-col items-center gap-0.5 py-2 rounded-2xl text-xs md:text-[11px] font-semibold transition-colors ${![`/`, `/contas`, `/gastos`].includes(pathname) ? `bg-[var(--sky)] text-[var(--navy-2)]` : `text-ink/65`}`}
        >
          <MenuIcon size={20} strokeWidth={2} />
          Mais
        </button>
      </nav>
      {maisAberto && (
        <Modal title={state.household.name} onClose={() => setMaisAberto(false)}>
          <nav className="grid grid-cols-3 gap-2" aria-label="Todas as telas">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === `/`}
                onClick={() => setMaisAberto(false)}
                className={({ isActive }) =>
                  `box !rounded-2xl flex flex-col items-center justify-center gap-1.5 py-4 text-xs font-semibold text-center ${isActive ? `ring-2 ring-[var(--navy-2)]` : ``}`
                }
              >
                <Icon size={22} strokeWidth={2} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <button
              type="button"
              data-tour="menu-tutorial-mobile"
              className="btn flex items-center justify-center gap-1.5"
              onClick={() => {
                setMaisAberto(false);
                window.dispatchEvent(new Event(OPEN_TUTORIAL));
              }}
            >
              <GraduationCapIcon size={16} /> Tutorial
            </button>
            <button
              type="button"
              className="btn flex items-center justify-center gap-1.5 text-[var(--danger-fg)]"
              onClick={() => {
                setMaisAberto(false);
                leave();
              }}
            >
              <LogOutIcon size={16} /> {leaveLabel}
            </button>
          </div>
          <Assinatura className="text-center mt-4" />
        </Modal>
      )}
      {t && <ExpenseForm onClose={() => n(false)} />}
      <Tutorial />
    </div>
  );
}
