import { useEffect, useMemo, useRef, useState } from "react";
import { DEMO_STORAGE_KEY, createDemoState, loadDemoState } from "../lib/demo";
import { StoreContext, newId, useStoreActions } from "./store";

export function DemoStore({ children }) {
  let [t, n] = useState(loadDemoState),
    r = useRef(t);
  r.current = t;
  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(t));
    } catch {}
  }, [t]);
  let i = useStoreActions(
    t,
    useMemo(() => {
      let e = (e, t, r, i) =>
        n((n) => {
          let a = n[e],
            o = a.some((e) => e.id === t.id);
          if (o && i) return n;
          let s = o ? a.map((e) => (e.id === t.id ? t : e)) : [...a, t];
          return {
            ...n,
            [e]: s,
            history: [r, ...n.history],
          };
        });
      return {
        create: (t, n, r) => e(t, n, r, true),
        update: (t, n, r, i) =>
          e(
            t,
            {
              ...n,
              ...r,
              updatedBy: i.by,
              updatedAt: i.at,
              rev: n.rev + 1,
            },
            i,
            false,
          ),
        hardDelete: (e, t) =>
          n((n) => ({
            ...n,
            [e]: n[e].filter((e) => e.id !== t),
          })),
        log: (e) =>
          n((t) => ({
            ...t,
            history: [e, ...t.history],
          })),
        setPrefs: (e) =>
          n((t) => ({
            ...t,
            prefs: e,
          })),
        putReceipt: (e, t) => {
          let r = newId();
          n((e) => ({
            ...e,
            receipts: {
              ...e.receipts,
              [r]: t,
            },
          }));
          return r;
        },
        getReceipt: async (e) => r.current.receipts?.[e] ?? null,
        deleteReceipt: (e) =>
          n((t) => {
            let { [e]: n, ...r } = t.receipts ?? {};
            return {
              ...t,
              receipts: r,
            };
          }),
        addComment: (e) =>
          n((t) => ({
            ...t,
            comments: [e, ...(t.comments ?? [])],
          })),
        deleteComment: (e) =>
          n((t) => ({
            ...t,
            comments: t.comments.filter((t) => t.id !== e),
          })),
        setHouseholdName: (nome) =>
          n((n) => ({ ...n, household: { ...n.household, name: nome } })),
        setMyColor: (e, t) =>
          n((n) => ({
            ...n,
            household: {
              ...n.household,
              memberColors: {
                ...n.household.memberColors,
                [e]: t,
              },
            },
          })),
      };
    }, []),
    useMemo(
      () => ({
        mode: `demo`,
        resetDemo: () => n(createDemoState()),
        switchUser: () =>
          n((e) => ({
            ...e,
            me: e.household.memberIds.find((t) => t !== e.me),
          })),
      }),
      [],
    ),
  );
  return <StoreContext.Provider value={i}>{children}</StoreContext.Provider>;
}
