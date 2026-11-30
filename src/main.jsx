import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { THEME_KEYS } from "./lib/cores";

import "./index.css";
// O modo de teste foi removido: limpa o que ele deixou no aparelho
try {
  localStorage.removeItem(`casal-financas-teste`);
  localStorage.removeItem(`casal-financas-demo-v1`);
} catch {}
if (location.pathname === `/teste` || location.pathname === `/demo`)
  history.replaceState(null, ``, `/`);

try {
  const salvo = localStorage.getItem(`casal-financas-theme`);
  document.documentElement.dataset.theme = THEME_KEYS.includes(salvo)
    ? salvo
    : `azul`;
} catch {}

// Quando sai versão nova do app, recarrega uma vez para usá-la na hora
// (só se já havia uma versão instalada, para não recarregar na 1ª visita).
if (`serviceWorker` in navigator && navigator.serviceWorker.controller) {
  let recarregou = false;
  navigator.serviceWorker.addEventListener(`controllerchange`, () => {
    if (recarregou) return;
    recarregou = true;
    location.reload();
  });
  // confere atualização ao voltar para o app (celular deixa aberto em segundo plano)
  document.addEventListener(`visibilitychange`, () => {
    if (document.visibilityState === `visible`)
      navigator.serviceWorker.getRegistration().then((r) => r?.update());
  });
}

createRoot(document.getElementById(`root`)).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
