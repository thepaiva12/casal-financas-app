import {
  GoogleAuthProvider,
  deleteUser,
  reauthenticateWithPopup,
} from "firebase/auth";
import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { firestoreDb, limparDadosLocais } from "../firebase";
import { DEFAULT_CATEGORIES } from "./categorias";

export const COLLECTIONS = [
  `incomes`,
  `bills`,
  `billOccurrences`,
  `expenses`,
  `categories`,
  `goals`,
  `goalMovements`,
  `limits`,
  `cards`,
  `cardPurchases`,
];

export function fromSnapshot(e) {
  let t =
      e.data({
        serverTimestamps: `estimate`,
      }) ?? {},
    n = {
      id: e.id,
    };
  for (let [e, r] of Object.entries(t))
    n[e] = r instanceof Timestamp ? r.toDate().toISOString() : r;
  return n;
}

export function friendlyError(e) {
  let t = e?.code ?? ``;
  return t.includes(`permission-denied`)
    ? `O servidor recusou a alteração. Atualize a página e tente de novo.`
    : t.includes(`unavailable`)
      ? `Sem conexão. O que você lançou será enviado quando a internet voltar.`
      : t.includes(`popup-closed`)
        ? `Login cancelado.`
        : `Algo deu errado. Tente de novo.`;
}

// Enquanto a conta é excluída, o app não grava nada sozinho (senão recria
// categorias/histórico no meio da exclusão e o servidor passa a recusar).
let gravacoesPausadas = false;
export const pausarGravacoes = (v = true) => {
  gravacoesPausadas = v;
};

export function createRemoteApi(e, t, n) {
  let r = firestoreDb,
    i = (t, n) => doc(r, `households`, e, t, n),
    a = (t) => doc(r, `households`, e, `history`, t.id),
    o = (e) => ({
      ...e,
      id: undefined,
      at: serverTimestamp(),
      by: t,
    }),
    // Mostra no console QUAL gravação falhou (coleção/documento), para achar regras que recusam
    fail = (what, silent) => (err) => n(err, what, silent),
    s = (e, what, silent) =>
      gravacoesPausadas ? Promise.resolve() : e.commit().catch(fail(what, silent));
  return {
    create(e, t, n, opts = {}) {
      let c = writeBatch(r),
        { id, createdAt, updatedAt, ...f } = t;
      c.set(i(e, String(id)), {
        ...f,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      c.set(a(n), o(n));
      if (gravacoesPausadas) return;
      const ref = i(e, String(id));
      c.commit().catch(async (err) => {
        fail(`criar ${e}/${id}`, opts.silent)(err);
        if (!opts.onError) return;
        // Recusado porque o outro celular criou o mesmo item antes? Então não é erro.
        let existe = false;
        if (err?.code === `permission-denied`)
          try {
            existe = (await getDocFromServer(ref)).exists();
          } catch {}
        opts.onError(err, { existe });
      });
    },
    update(e, n, c, l) {
      let u = writeBatch(r),
        d = {
          ...c,
          updatedBy: t,
          updatedAt: serverTimestamp(),
          rev: n.rev + 1,
        };
      d.deletedAt &&= serverTimestamp();
      u.update(i(e, n.id), d);
      u.set(a(l), o(l));
      s(u, `atualizar ${e}/${n.id} (campos: ${Object.keys(c).join(`, `)})`);
    },
    hardDelete(e, t) {
      if (gravacoesPausadas) return;
      // limpeza automática: se o servidor recusar (ex.: já foi apagado), não avisa
      deleteDoc(i(e, t)).catch(fail(`apagar de vez ${e}/${t}`, true));
    },
    log(e) {
      let t = writeBatch(r);
      t.set(a(e), o(e));
      s(t, `histórico ${e.id}`);
    },
    putReceipt(i, a) {
      let o = doc(collection(r, `households`, e, `receipts`));
      setDoc(o, {
        occurrenceId: i,
        mime: a.mime,
        dataUrl: a.dataUrl,
        size: a.size,
        createdBy: t,
        createdAt: serverTimestamp(),
      }).catch(fail(`comprovante`));
      return o.id;
    },
    async getReceipt(t) {
      let n = await getDoc(doc(r, `households`, e, `receipts`, t));
      if (!n.exists()) return null;
      let i = n.data();
      return {
        mime: i.mime,
        dataUrl: i.dataUrl,
        size: i.size,
      };
    },
    deleteReceipt(t) {
      deleteDoc(doc(r, `households`, e, `receipts`, t)).catch(
        fail(`apagar comprovante`),
      );
    },
    addComment(i) {
      let { id, at, ...s } = i;
      setDoc(doc(r, `households`, e, `comments`, id), {
        ...s,
        by: t,
        at: serverTimestamp(),
      }).catch(fail(`comentário`));
    },
    deleteComment(t) {
      deleteDoc(doc(r, `households`, e, `comments`, t)).catch(
        fail(`apagar comentário`),
      );
    },
    setHouseholdName(nome) {
      updateDoc(doc(r, `households`, e), { name: nome }).catch(
        fail(`nome do lar`),
      );
    },
    setMyColor(t, i) {
      updateDoc(doc(r, `households`, e), {
        [`memberColors.${t}`]: i,
      }).catch(fail(`cor ${i}`));
    },
    setPrefs(e) {
      updateDoc(doc(r, `users`, t), {
        prefs: e,
      }).catch(fail(`preferências`));
    },
  };
}

export function generateInviteCode() {
  let e = crypto.getRandomValues(new Uint32Array(10)),
    t = Array.from(e, (e) => `ABCDEFGHJKMNPQRSTUVWXYZ23456789`[e % 31]).join(
      ``,
    );
  return `${t.slice(0, 5)}-${t.slice(5)}`;
}

export async function createInvite(e, t) {
  let n = generateInviteCode();
  await setDoc(doc(firestoreDb, `invites`, n), {
    householdId: e,
    createdBy: t,
    usedBy: null,
    expiresAt: Timestamp.fromMillis(Date.now() + 1692e5),
  });
  return n;
}

export async function createHousehold(e, t, n) {
  let r = firestoreDb,
    i = doc(collection(r, `households`));
  await setDoc(i, {
    name: t,
    memberIds: [e.uid],
    memberNames: {
      [e.uid]: n,
    },
    createdBy: e.uid,
    createdAt: serverTimestamp(),
    joinedWithInvite: null,
  });
  await setDoc(
    doc(r, `users`, e.uid),
    {
      householdId: i.id,
    },
    {
      merge: true,
    },
  );
  let a = writeBatch(r);
  for (let { id, name, icon, group } of DEFAULT_CATEGORIES)
    a.set(doc(r, `households`, i.id, `categories`, id), {
      name: name,
      icon: icon,
      group: group,
      archived: false,
      createdBy: e.uid,
      createdAt: serverTimestamp(),
      updatedBy: e.uid,
      updatedAt: serverTimestamp(),
      rev: 1,
      deletedAt: null,
      deletedBy: null,
    }),
      a.set(doc(r, `households`, i.id, `history`, `${id}_1`), {
        entity: `category`,
        entityId: id,
        entityLabel: name,
        action: `create`,
        by: e.uid,
        at: serverTimestamp(),
        changes: null,
        meta: null,
      });
  await a.commit();
}

export async function acceptInvite(e, t, n) {
  let r = firestoreDb,
    i = t.trim().toUpperCase().replace(/\s/g, ``),
    a = await getDoc(doc(r, `invites`, i));
  if (!a.exists())
    throw Error(`Código não encontrado. Confira com quem te convidou.`);
  let o = a.data();
  if (o.usedBy) throw Error(`Este código já foi usado. Peça um novo.`);
  if (o.expiresAt.toMillis() < Date.now())
    throw Error(`Este código expirou. Peça um novo.`);
  let s = writeBatch(r),
    c = doc(r, `households`, o.householdId);
  s.update(c, {
    memberIds: arrayUnion(e.uid),
    [`memberNames.${e.uid}`]: n,
    joinedWithInvite: i,
  });
  s.update(doc(r, `invites`, i), {
    usedBy: e.uid,
  });
  s.set(
    doc(r, `users`, e.uid),
    {
      householdId: o.householdId,
    },
    {
      merge: true,
    },
  );
  await s.commit();
}

export async function findHouseholds(e) {
  return (
    await getDocs(
      query(
        collection(firestoreDb, `households`),
        where(`memberIds`, `array-contains`, e),
      ),
    )
  ).docs.map((e) => fromSnapshot(e));
}

export async function setCurrentHousehold(e, t) {
  await setDoc(
    doc(firestoreDb, `users`, e),
    {
      householdId: t,
    },
    {
      merge: true,
    },
  );
}

// Já saí do lar? (o lar sumiu, foi fechado ou não me lista mais).
// Depois de sair, ler o lar é recusado: isso também conta como "saí".
async function jaSaiDoLar(ref, uid) {
  try {
    const s = await getDocFromServer(ref);
    return !s.exists() || !(s.data().memberIds ?? []).includes(uid);
  } catch (x) {
    return x?.code === `permission-denied`;
  }
}

// Apaga o perfil e o login e limpa o aparelho (último passo da exclusão)
async function apagarPerfilELogin(e) {
  await deleteDoc(doc(firestoreDb, `users`, e.uid));
  await deleteUser(e);
  await limparDadosLocais();
}

export async function leaveHousehold(e, t) {
  let n = firestoreDb;
  await reauthenticateWithPopup(e, new GoogleAuthProvider());
  pausarGravacoes(true);
  try {
    let r = doc(n, `households`, t.id);
    if (t.memberIds.length === 1) {
      let e = [];
      for (let r of [...COLLECTIONS, `history`, `receipts`, `comments`]) {
        let i = await getDocs(collection(n, `households`, t.id, r));
        e.push(...i.docs.map((e) => e.ref));
      }
      for (let t = 0; t < e.length; t += 400) {
        let r = writeBatch(n);
        e.slice(t, t + 400).forEach((e) => r.delete(e));
        await r.commit();
      }
      // Lápide: o id do lar nunca fica livre para outra conta recriar
      try {
        await updateDoc(r, {
          memberIds: [],
          memberNames: {},
          memberColors: {},
          closedAt: serverTimestamp(),
        });
      } catch (x) {
        // a gravação pode ter chegado e ser reenviada; se já fechou, segue
        if (!(await jaSaiDoLar(r, e.uid))) throw x;
      }
    } else {
      try {
        await updateDoc(r, {
          memberIds: arrayRemove(e.uid),
          [`memberNames.${e.uid}`]: deleteField(),
          [`memberColors.${e.uid}`]: deleteField(),
        });
      } catch (x) {
        if (!(await jaSaiDoLar(r, e.uid))) throw x;
      }
    }
    await apagarPerfilELogin(e);
  } catch (x) {
    pausarGravacoes(false);
    throw x;
  }
}

// Excluir a conta de quem não tem lar (ou cujo lar já foi fechado)
export async function deleteAccountWithoutHousehold(e) {
  await reauthenticateWithPopup(e, new GoogleAuthProvider());
  pausarGravacoes(true);
  try {
    await apagarPerfilELogin(e);
  } catch (x) {
    pausarGravacoes(false);
    throw x;
  }
}
