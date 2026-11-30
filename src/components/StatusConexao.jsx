import { useEffect, useState } from "react";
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
