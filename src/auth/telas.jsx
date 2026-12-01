import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { useEffect, useState } from "react";
import { Loader2 as LoaderIcon } from "lucide-react";
import { Assinatura } from "../components/ui";
import { auth, sairDaConta } from "../firebase";
import {
  acceptInvite,
  createHousehold,
  deleteAccountWithoutHousehold,
  findHouseholds,
  friendlyError,
  setCurrentHousehold,
} from "../lib/firestore";
export function CenteredScreen({ children }) {
  return (
    <div className="min-h-dvh flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {children}
        <Assinatura className="mt-8 text-center" />
      </div>
    </div>
  );
}
// Tela enquanto os dados do lar sincronizam com o servidor
export function LoadingScreen({ feitos = 0, total = 0 }) {
  const pct = total ? Math.round((feitos / total) * 100) : 0;
  return (
    <CenteredScreen>
      <div className="box-strong p-6 text-center" role="status" aria-live="polite">
        <p className="text-2xl font-extrabold">Casal Finanças</p>
        <LoaderIcon
          size={36}
          strokeWidth={2.5}
          className="animate-spin mx-auto my-5 text-[var(--navy-2)]"
        />
        <p className="font-semibold">
          {total ? `Sincronizando seus dados…` : `Carregando…`}
        </p>
        {total > 0 && (
          <>
            <div className="h-2 rounded-full bg-[var(--sky)] overflow-hidden mt-4">
              <div
                className="h-full rounded-full bg-[var(--navy-2)] transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-ink/70 mt-2 num">{pct}%</p>
          </>
        )}
      </div>
    </CenteredScreen>
  );
}

export function LoginScreen() {
  let [selectedItem, selectedItem2] = useState(null);
  async function value() {
    selectedItem2(null);
    let value2 = new GoogleAuthProvider();
    try {
      if (window.matchMedia(`(display-mode: standalone)`).matches) {
        await signInWithRedirect(auth, value2);
      } else {
        await signInWithPopup(auth, value2);
      }
    } catch (value3) {
      selectedItem2(friendlyError(value3));
    }
  }
  return (
    <CenteredScreen>
      <div className="box-strong p-7 text-center">
        <img
          src="/icon-v2.svg"
          alt=""
          className="size-20 mx-auto mb-4 drop-shadow-[0_14px_24px_rgb(11_31_75/0.35)]"
        />
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Casal Finanças
        </h1>
        <p className="mb-6 text-ink/70">
          Entradas, contas e gastos do casal, em tempo real nos dois celulares.
        </p>
        <button className="btn btn-ink w-full mb-3 py-3" onClick={value}>
          Entrar com Google
        </button>
        <p className="text-xs md:text-[10px] text-ink/65 mb-1">
          Protegido pelo reCAPTCHA. Valem a{" "}
          <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Política de Privacidade
          </a>{" "}
          e os{" "}
          <a className="underline" href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
            Termos
          </a>{" "}
          do Google.
        </p>
        {selectedItem && (
          <p className="text-sm font-bold">
            {`! `}
            {selectedItem}
          </p>
        )}
      </div>
    </CenteredScreen>
  );
}
// Excluir a conta sem ter um lar aberto (ex.: lar fechado numa exclusão que parou no meio)
function ExcluirContaSemLar() {
  const [erro, setErro] = useState(null),
    [indo, setIndo] = useState(false);
  async function excluir() {
    if (!confirm(`Excluir sua conta de vez? Seu login e seu perfil serão apagados.`)) return;
    setErro(null);
    setIndo(true);
    try {
      await deleteAccountWithoutHousehold(auth.currentUser);
    } catch (e) {
      setErro(friendlyError(e));
      setIndo(false);
    }
  }
  return (
    <>
      <button className="text-sm underline text-[var(--danger-fg)]" disabled={indo} onClick={excluir}>
        {indo ? `Excluindo…` : `Excluir minha conta`}
      </button>
      {erro && <p className="w-full text-center text-sm font-bold text-[var(--danger-fg)]">! {erro}</p>}
    </>
  );
}

export function FindHousehold({ user }) {
  let [selectedItem, selectedItem2] = useState(null);
  useEffect(() => {
    findHouseholds(user.uid)
      .then(selectedItem2)
      .catch(() => selectedItem2([]));
  }, [user.uid]);
  return selectedItem === null ? (
    <CenteredScreen>Procurando seus dados…</CenteredScreen>
  ) : selectedItem.length > 0 ? (
    <ChooseHousehold user={user} households={selectedItem} />
  ) : (
    <CreateOrJoinHousehold user={user} />
  );
}
export function ChooseHousehold({ user, households }) {
  let [isOpen, isOpen2] = useState(false),
    [selectedItem, selectedItem2] = useState(null);
  async function value(item) {
    isOpen2(true);
    try {
      await setCurrentHousehold(user.uid, item);
    } catch (value2) {
      selectedItem2(friendlyError(value2));
      isOpen2(false);
    }
  }
  return (
    <CenteredScreen>
      <div className="box-strong p-5">
        <h1 className="text-xl font-bold mb-1">Encontramos seus dados</h1>
        <p className="text-sm mb-4">
          {`Você já faz parte `}
          {households.length > 1 ? `destes lares` : `deste lar`}. Toque para
          entrar:
        </p>
        <div className="space-y-2">
          {households.map((item) => (
            <button
              key={item.id}
              className="btn w-full text-left"
              disabled={isOpen}
              onClick={() => value(item.id)}
            >
              {item.name}
              <span className="block text-xs font-normal normal-case">
                {Object.values(item.memberNames ?? {}).join(` e `)}
              </span>
            </button>
          ))}
        </div>
        {selectedItem && (
          <p className="text-sm font-bold mt-3">
            {`! `}
            {selectedItem}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        <button className="text-sm underline" onClick={() => sairDaConta()}>
          Sair
        </button>
        <ExcluirContaSemLar />
      </div>
    </CenteredScreen>
  );
}
export function CreateOrJoinHousehold({ user }) {
  let value = new URLSearchParams(location.search),
    [value2, value3] = useState(user.displayName?.split(` `)[0] ?? ``),
    [value4, value5] = useState(``),
    [value6, value7] = useState(value.get(`convite`) ?? ``),
    [isOpen, isOpen2] = useState(false),
    [selectedItem, selectedItem2] = useState(null);
  async function value8(item) {
    if (!value2.trim()) return selectedItem2(`Diga como quer ser chamado(a)`);
    isOpen2(true);
    selectedItem2(null);
    try {
      await item();
      history.replaceState(null, ``, `/`);
    } catch (value9) {
      selectedItem2(
        value9 instanceof Error && !value9.code
          ? value9.message
          : friendlyError(value9),
      );
    } finally {
      isOpen2(false);
    }
  }
  return (
    <CenteredScreen>
      <div className="box-strong p-5 mb-4">
        <p className="label mb-1">
          {`Olá, `}
          {user.email}
        </p>
        <label className="block">
          <span className="label block mb-1">
            Como você quer ser chamado(a)
          </span>
          <input
            className="field"
            value={value2}
            onChange={(event) => value3(event.target.value)}
          />
        </label>
      </div>
      <div className="box-strong p-5 mb-4">
        <h2 className="text-lg font-bold mb-2">Tenho um código</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!isOpen && value6.trim())
              value8(() => acceptInvite(user, value6, value2.trim()));
          }}
        >
        <input
          className="field num mb-3"
          placeholder="ABCDE-FGHJK"
          value={value6}
          onChange={(event) => value7(event.target.value)}
        />

        <button
          type="submit"
          className="btn btn-ink w-full"
          disabled={isOpen || !value6.trim()}
        >
          Entrar no lar
        </button>
        </form>
      </div>
      <div className="box-strong p-5">
        <h2 className="text-lg font-bold mb-1">Começar</h2>
        <p className="text-sm mb-3">
          Use sozinho(a) ou em casal. Você pode convidar seu parceiro(a) quando
          quiser, em Configurações.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!isOpen && value4.trim())
              value8(() => createHousehold(user, value4.trim(), value2.trim()));
          }}
        >
        <input
          className="field mb-3"
          placeholder="Minhas finanças ou Casa Ana e Bruno"
          value={value4}
          onChange={(event) => value5(event.target.value)}
        />

        <button
          type="submit"
          className="btn w-full"
          disabled={isOpen || !value4.trim()}
        >
          Começar
        </button>
        </form>
      </div>
      {selectedItem && (
        <p className="danger p-2 mt-4 text-sm font-bold">
          {`! `}
          {selectedItem}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        <button className="text-sm underline" onClick={() => sairDaConta()}>
          Sair
        </button>
        <ExcluirContaSemLar />
      </div>
    </CenteredScreen>
  );
}
