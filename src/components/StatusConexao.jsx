import { OPEN_TUTORIAL } from "./Tutorial";
import { useEffect, useState } from "react";
import { exitDemo, isDemoMode } from "../lib/demo";
import { useStore } from "../store/store";
export function useOnline() {
  let [value, value2] = useState(() => navigator.onLine);
  useEffect(() => {
    let value3 = () => value2(true),
      value4 = () => value2(false);
    window.addEventListener(`online`, value3);
    window.addEventListener(`offline`, value4);
    return () => {
      window.removeEventListener(`online`, value3);
      window.removeEventListener(`offline`, value4);
    };
  }, []);
  return value;
}
export function ConnectionBanner() {
  let value = useOnline(),
    { extras } = useStore();
  return value ? (
    extras.pending ? (
      <p
        role="status"
        className="selected text-xs font-semibold mx-3 md:mx-8 mt-3 px-4 py-2 rounded-full"
      >
        Enviando alterações…
      </p>
    ) : null
  ) : (
    <p
      role="status"
      className="danger text-xs font-semibold mx-3 md:mx-8 mt-3 px-4 py-2 rounded-full"
    >
      ! Sem internet. O que você lançar fica guardado neste aparelho e
      sincroniza quando a conexão voltar.
    </p>
  );
}
export function DemoBanner() {
  return isDemoMode() ? (
    <div
      role="status"
      className="glass text-xs font-semibold mx-3 md:mx-8 mt-3 pl-4 pr-2 py-2 rounded-full shadow-[var(--shadow-sm)] flex items-center justify-between gap-2"
    >
      <span className="sm:hidden">Modo de teste · dados de exemplo</span>
      <span className="hidden sm:inline">
        MODO DE TESTE · dados de exemplo, ficam só neste aparelho. Nada vai para
        a nuvem.
      </span>
      <span className="flex gap-2">
        <button
          className="btn btn-sm"
          onClick={() => window.dispatchEvent(new Event(OPEN_TUTORIAL))}
        >
          <span className="sm:hidden">Tour</span>
          <span className="hidden sm:inline">Ver tutorial</span>
        </button>
        <button className="btn btn-sm btn-ink" onClick={exitDemo}>
          Sair<span className="hidden sm:inline">&nbsp;do teste</span>
        </button>
      </span>
    </div>
  ) : null;
}
