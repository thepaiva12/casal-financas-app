import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDocFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { FindHousehold, LoadingScreen, LoginScreen } from "../auth/telas";
import { auth, firestoreDb, sairDaConta } from "../firebase";
import {
  COLLECTIONS,
  createInvite,
  createRemoteApi,
  findHouseholds,
  friendlyError,
  fromSnapshot,
  leaveHousehold,
  setCurrentHousehold,
} from "../lib/firestore";
import { DEFAULT_PREFS } from "./padroes";
import { StoreContext, useStoreActions } from "./store";

export function FirebaseStore({ children }) {
  let [t, n] = useState(undefined),
    [r, i] = useState(null),
    [a, o] = useState(null),
    [s, c] = useState({}),
    [l, u] = useState(null),
    [d, f] = useState(new Set()),
    // true quando as cobranças vieram do servidor (não só da cópia local do navegador)
    [occSynced, setOccSynced] = useState(false),
    // coleções que já vieram do servidor (para a tela de carregando esperar a sincronização)
    [fromServer, setFromServer] = useState(new Set()),
    // depois de um tempo (ou sem internet) mostra o que tiver no aparelho
    [cansou, setCansou] = useState(false),
    // o lar do perfil foi fechado ou não é mais meu: volta para a tela inicial
    [larPerdido, setLarPerdido] = useState(false);
  useEffect(() => onAuthStateChanged(auth, (e) => n(e)), []);
  useEffect(() => {
    if (!t) return i(null);
    let e = doc(firestoreDb, `users`, t.uid);
    getDocFromServer(e)
      .then((n) => {
        if (!n.exists())
          return setDoc(
            e,
            {
              displayName: t.displayName ?? ``,
              email: t.email ?? ``,
              photoURL: t.photoURL ?? ``,
              prefs: DEFAULT_PREFS,
            },
            {
              merge: true,
            },
          );
      })
      .catch(() => {});
    return onSnapshot(
      e,
      { includeMetadataChanges: true },
      (e) => {
        let t = e.data();
        if (t) {
          // O lar só vale depois que o servidor confirmar a gravação: ao entrar
          // com convite, a cópia local mostra o lar antes de a pessoa virar
          // membro lá, e ler cedo demais faz o servidor recusar (tela presa em
          // "Carregando…").
          const pendente = e.metadata.hasPendingWrites;
          i((antes) => ({
            householdId: pendente
              ? (antes?.householdId ?? null)
              : (t.householdId ?? null),
            prefs: {
              ...DEFAULT_PREFS,
              ...t.prefs,
            },
          }));
        }
      },
      (e) => u(friendlyError(e)),
    );
  }, [t]);
  let p = r?.householdId ?? null;
  useEffect(() => {
    setLarPerdido(false);
    if (!t || !p) return o(null);
    setFromServer(new Set());
    setCansou(!navigator.onLine);
    let timer = setTimeout(() => setCansou(true), 10000);
    const marcar = (nome, snap) => {
      if (snap.metadata.fromCache) return;
      setFromServer((antes) => {
        if (antes.has(nome)) return antes;
        let novo = new Set(antes);
        novo.add(nome);
        return novo;
      });
    };
    let e = firestoreDb,
      n = [
        onSnapshot(
          doc(e, `households`, p),
          { includeMetadataChanges: true },
          (e) => {
            const h = e.exists() ? fromSnapshot(e) : null;
            if (!h || h.closedAt || !(h.memberIds ?? []).includes(t.uid)) {
              if (!e.metadata.fromCache) setLarPerdido(true);
              return o(null);
            }
            o(h);
            marcar(`household`, e);
          },
          (e) =>
            e?.code === `permission-denied` ? setLarPerdido(true) : u(friendlyError(e)),
        ),
        ...COLLECTIONS.map((t) =>
          onSnapshot(
            collection(e, `households`, p, t),
            {
              includeMetadataChanges: true,
            },
            (e) => {
              c((n) => ({
                ...n,
                [t]: e.docs.map((e) => fromSnapshot(e)),
              }));
              if (t === `billOccurrences`) setOccSynced(!e.metadata.fromCache);
              marcar(t, e);
              f((n) => {
                if (e.metadata.hasPendingWrites === n.has(t)) return n;
                let r = new Set(n);
                if (e.metadata.hasPendingWrites) {
                  r.add(t);
                } else {
                  r.delete(t);
                }
                return r;
              });
            },
            (e) => u(friendlyError(e)),
          ),
        ),
        onSnapshot(
          query(
            collection(e, `households`, p, `history`),
            orderBy(`at`, `desc`),
            limit(300),
          ),
          { includeMetadataChanges: true },
          (e) => {
            c((t) => ({
              ...t,
              history: e.docs.map((e) => fromSnapshot(e)),
            }));
            marcar(`history`, e);
          },
          (e) => u(friendlyError(e)),
        ),
        onSnapshot(
          query(
            collection(e, `households`, p, `comments`),
            orderBy(`at`, `desc`),
            limit(500),
          ),
          { includeMetadataChanges: true },
          (e) => {
            c((t) => ({
              ...t,
              comments: e.docs.map((e) => fromSnapshot(e)),
            }));
            marcar(`comments`, e);
          },
          (e) => u(friendlyError(e)),
        ),
      ];
    return () => {
      clearTimeout(timer);
      n.forEach((e) => e());
    };
  }, [t, p]);
  let m = useMemo(
      () =>
        t === undefined
          ? {
              kind: `loading`,
            }
          : t === null
            ? {
                kind: `signed-out`,
              }
            : r
              ? r.householdId && !larPerdido
                ? a
                  ? {
                      kind: `ready`,
                      user: t,
                      household: a,
                    }
                  : {
                      kind: `loading`,
                    }
                : {
                    kind: `no-household`,
                    user: t,
                  }
              : {
                  kind: `loading`,
                },
      [t, r, a, larPerdido],
    ),
    h = COLLECTIONS.every((e) => s[e]) && s.history && s.comments;
  const total = COLLECTIONS.length + 3,
    sincronizado = fromServer.size >= total;
  if (m.kind === `loading`) return <LoadingScreen />;
  if (m.kind === `ready` && (!h || (!sincronizado && !cansou)))
    return <LoadingScreen feitos={fromServer.size} total={total} />;
  if (m.kind === `signed-out`) return <LoginScreen />;
  if (m.kind === `no-household`) return <FindHousehold user={m.user} />;
  let g = {
    household: m.household,
    me: m.user.uid,
    prefs: r.prefs,
    history: s.history,
    comments: s.comments,
    ...s,
  };
  return (
    <SyncStatus
      state={g}
      user={m.user}
      syncError={l}
      pending={d.size > 0}
      serverSynced={occSynced}
      onError={(e) => u(friendlyError(e))}
      clearError={() => u(null)}
    >
      {children}
    </SyncStatus>
  );
}

export function SyncStatus({
  state,
  user,
  syncError,
  pending,
  serverSynced,
  onError,
  clearError,
  children,
}) {
  let s = state.household.id,
    c = useStoreActions(
      state,
      useMemo(
        () =>
          createRemoteApi(s, user.uid, (e, what, silent) => {
            // automáticas recusadas ficam só no nível "debug" do console
            (silent ? console.debug : console.error)(
              `[Firestore] recusou: ${what ?? `?`}`,
              e.code ?? ``,
              e,
            );
            // gravações automáticas (feitas sem a pessoa pedir) não mostram a faixa vermelha
            if (!silent) onError(e);
          }),
        [s, user.uid],
      ),
      useMemo(
        () => ({
          mode: `live`,
          photoURL: user.photoURL ?? null,
          signOut: () => void sairDaConta(),
          createInvite: () => createInvite(s, user.uid),
          deleteAccount: () => leaveHousehold(user, state.household),
          listHouseholds: () => findHouseholds(user.uid),
          switchHousehold: (e) => setCurrentHousehold(user.uid, e),
          syncError: syncError,
          serverSynced: serverSynced,
          pending: pending,
        }),
        [s, user, syncError, pending, serverSynced, state.household],
      ),
    );
  return (
    <StoreContext.Provider value={c}>
      {syncError && (
        <button
          className="danger w-full p-2 text-sm font-bold text-left"
          onClick={clearError}
        >
          {`! `}
          {syncError}
          {` (toque para fechar)`}
        </button>
      )}
      {children}
    </StoreContext.Provider>
  );
}
