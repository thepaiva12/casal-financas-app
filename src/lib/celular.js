import { useEffect, useState } from "react";

// Celular = tela menor que 768px (tablet e computador usam a versão completa)
const CONSULTA = `(max-width: 767px)`;

export const isPhone = () =>
  typeof window !== `undefined` && window.matchMedia(CONSULTA).matches;

export function useIsPhone() {
  const [phone, setPhone] = useState(isPhone);
  useEffect(() => {
    const m = window.matchMedia(CONSULTA);
    const mudou = () => setPhone(m.matches);
    m.addEventListener(`change`, mudou);
    return () => m.removeEventListener(`change`, mudou);
  }, []);
  return phone;
}

// Abre o formulário de novo gasto de qualquer lugar
export const OPEN_NEW_EXPENSE = `abrir-novo-gasto`;
export const openNewExpense = () =>
  window.dispatchEvent(new Event(OPEN_NEW_EXPENSE));

// Telas que existem no celular; as outras são para computador/tablet
export const PHONE_ROUTES = [`/`, `/contas`, `/entradas`, `/gastos`];
