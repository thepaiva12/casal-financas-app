import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useIsPhone } from "../lib/celular";
import { enteredDemoNow } from "../lib/demo";

// Tour guiado do modo de teste: passa por todas as telas, escurece a tela e
// ilumina uma parte de cada vez com um balão explicando.
// - `route`: tela do passo (o tour navega até ela sozinho)
// - `target`: nomes de data-tour="..." (o primeiro visível é usado; vários
//   nomes cobrem computador e celular). Sem alvo, o balão fica no centro.
// Para abrir de qualquer lugar: window.dispatchEvent(new Event(OPEN_TUTORIAL))

export const OPEN_TUTORIAL = `abrir-tutorial`;
const DONE_KEY = `casal-financas-tutorial-visto`;

const STEPS = [
  // Painel
  {
    route: `/`,
    screen: `Painel`,
    title: `Bem-vindo ao Casal Finanças 👋`,
    text: `Este é um teste com dados de exemplo da Ana e do Bruno. Mexa à vontade: nada vai para a nuvem. Vou te mostrar todas as telas em 2 minutos.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`kpis`],
    title: `O mês num relance`,
    text: `Quanto entrou, quanto vai para contas e gastos, e quanto ainda sobra para o casal.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`orcamento`],
    title: `Quanto ainda dá para gastar`,
    text: `O que sobra do mês vira um limite por semana. Cada um vê quanto já usou.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`regra`],
    title: `Regra do orçamento`,
    text: `Como as entradas do mês estão sendo usadas: necessidades, desejos, futuro e dízimos e ofertas (regra 50/20/20/10, ou 50/30/20 em Configurações). Vermelho mostra onde ajustar.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`reserva`],
    title: `Reserva de emergência`,
    text: `Quantos meses do custo fixo o dinheiro guardado cobre. O recomendado é de 3 a 6 meses.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`meta`],
    title: `Meta em destaque`,
    text: `A meta mais perto de ser atingida aparece aqui, com quanto falta.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`gastos-mes`],
    title: `Para onde vai o dinheiro`,
    text: `Gastos do mês comparados com os meses anteriores e divididos por tipo: essenciais, dia a dia, dívidas…`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`mes`],
    title: `Navegue entre os meses`,
    text: `Veja meses passados ou planeje os próximos. Contas fixas e parcelas já aparecem sozinhas.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`avisos`],
    title: `Avisos`,
    text: `Contas vencendo ou atrasadas, limite estourado, meta atingida: o app avisa os dois.`,
  },
  {
    route: `/`,
    screen: `Painel`,
    target: [`menu`, `menu-mobile`],
    title: `Agora, as outras telas`,
    text: `Pelo menu você chega em todas. Vamos passear por elas.`,
  },
  // Contas
  {
    route: `/contas`,
    screen: `Contas`,
    target: [`contas-resumo`],
    title: `Contas do mês`,
    text: `Quantas contas há no mês, quantas já foram pagas, quais vencem logo e quais atrasaram. O cartão escuro compara quanto cada um paga.`,
  },
  {
    route: `/contas`,
    screen: `Contas`,
    click: `contas-aba-all`,
    target: [`contas-lista`],
    title: `Aba Todas`,
    text: `Todas as contas do mês, por vencimento. Toque no status para marcar como paga e anexar o comprovante.`,
  },
  {
    route: `/contas`,
    screen: `Contas`,
    click: `contas-aba-paid`,
    target: [`contas-lista`],
    title: `Aba Pagas`,
    text: `Só as contas já pagas, com quem pagou e quando. Tocou sem querer? Toque de novo para desmarcar.`,
  },
  {
    route: `/contas`,
    screen: `Contas`,
    click: `contas-aba-due`,
    target: [`contas-lista`],
    title: `Aba A vencer`,
    text: `As que ainda vão vencer. O sininho cria um lembrete na agenda do celular.`,
  },
  {
    route: `/contas`,
    screen: `Contas`,
    click: `contas-aba-late`,
    target: [`contas-lista`],
    title: `Aba Atrasadas`,
    text: `As que passaram do vencimento e ainda não foram pagas. O app também avisa no sino.`,
  },
  {
    route: `/contas`,
    screen: `Contas`,
    click: `contas-aba-all`,
    target: [`contas-acoes`],
    title: `Nova conta ou clonar o mês`,
    text: `Cadastre contas avulsas, fixas ou parceladas, com divisão igual, proporcional ao salário ou valores fixos.`,
  },
  // Entradas
  {
    route: `/entradas`,
    screen: `Entradas`,
    target: [`entradas-pessoa`],
    title: `Entradas de cada um`,
    text: `Salário e freelas de cada pessoa, e quanto sobra de cada fonte depois das contas.`,
  },
  {
    route: `/entradas`,
    screen: `Entradas`,
    target: [`titulo`],
    title: `Copiar do mês anterior`,
    text: `Salário todo mês igual? Um toque copia as entradas do mês passado.`,
  },
  // Gastos
  {
    route: `/gastos`,
    screen: `Gastos`,
    target: [`titulo`],
    title: `Gastos do dia a dia`,
    text: `Mercado, lanche, Uber… Lance na hora ou importe o extrato do banco (CSV ou OFX) e o app separa tudo.`,
  },
  {
    route: `/gastos`,
    screen: `Gastos`,
    target: [`novo-gasto-mobile`, `novo-gasto`],
    title: `O botão mais usado`,
    text: `Toque aqui de qualquer tela, digite o valor e pronto: aparece na hora no celular dos dois.`,
  },
  // Cartões
  {
    route: `/cartoes`,
    screen: `Cartões`,
    target: [`cartoes`],
    title: `Cartão de crédito`,
    text: `Lance a compra no + Gasto escolhendo o cartão e as parcelas. Cada fatura vira uma conta do mês em que vence, e aqui você vê o limite comprometido.`,
  },
  // Metas
  {
    route: `/metas`,
    screen: `Metas`,
    target: [`metas-saldos`],
    title: `Metas do casal`,
    text: `Quanto cada um já guardou e o total do casal.`,
  },
  {
    route: `/metas`,
    screen: `Metas`,
    target: [`titulo`],
    title: `Guardar, usar e devolver`,
    text: `Crie metas com prazo e o app calcula quanto guardar por mês e por semana para chegar lá.`,
  },
  // Análise
  {
    route: `/analise`,
    screen: `Análise`,
    click: `analise-aba-month`,
    target: [`analise-conteudo`],
    title: `Análise · Mês`,
    text: `Quanto sobra para cada um, separado por salário e freela.`,
  },
  {
    route: `/analise`,
    screen: `Análise`,
    click: `analise-aba-where`,
    target: [`analise-conteudo`],
    title: `Análise · Para onde foi`,
    text: `Os gastos por categoria, com o quanto cada uma pesa no mês e os limites que vocês definiram.`,
  },
  {
    route: `/analise`,
    screen: `Análise`,
    click: `analise-aba-evolution`,
    target: [`analise-conteudo`],
    title: `Análise · Evolução`,
    text: `Comparação com o mês anterior e o gráfico dos últimos 6 meses: entradas, saídas e quanto sobrou.`,
  },
  // Atividade
  {
    route: `/atividade`,
    screen: `Atividade`,
    target: [`titulo`],
    title: `Quem fez o quê`,
    text: `Tudo que cada um criou, mudou ou pagou fica registrado, com data e hora.`,
  },
  // Lixeira
  {
    route: `/lixeira`,
    screen: `Lixeira`,
    target: [`titulo`],
    title: `Apagou sem querer?`,
    text: `Itens excluídos ficam 30 dias na lixeira e voltam com um toque.`,
  },
  // Configurações
  {
    route: `/configuracoes`,
    screen: `Configurações`,
    target: [`config-cor`],
    title: `Sua cor`,
    text: `Azul, rosa, preto ou lilás: muda o app inteiro para você e pinta a sua etiqueta para os dois.`,
  },
  {
    route: `/configuracoes`,
    screen: `Configurações`,
    target: [`config-categorias`],
    title: `Categorias`,
    text: `Organize as categorias em essenciais, não essenciais, investimento e dívidas, do jeito de vocês.`,
  },
  {
    route: `/configuracoes`,
    screen: `Configurações`,
    target: [`config-dados`],
    title: `Seus dados são seus`,
    text: `Baixe tudo em planilha a qualquer momento.`,
  },
  // Fim
  {
    route: `/`,
    screen: `Pronto`,
    title: `Agora é com você ✨`,
    text: `Explore à vontade: lance gastos, pague contas, crie metas. Para usar de verdade com seu par, toque em Sair e entre com o Google.`,
  },
];

// Tour do celular: só as telas que existem no celular
const MOBILE_STEPS = [
  {
    route: `/`,
    screen: `Início`,
    title: `Bem-vindo ao Casal Finanças 👋`,
    text: `Este é um teste com dados de exemplo da Ana e do Bruno. Mexa à vontade: nada vai para a nuvem. No celular, o app mostra só o essencial.`,
  },
  {
    route: `/`,
    screen: `Início`,
    target: [`mobile-caixa`],
    title: `Caixa do mês`,
    text: `Quanto sobra para o casal: entradas menos contas, gastos e metas.`,
  },
  {
    route: `/`,
    screen: `Início`,
    target: [`mobile-gasto`],
    title: `Lançar gasto`,
    text: `Mercado, lanche, Uber… Digite o valor e pronto: aparece na hora no celular dos dois. O botão + embaixo faz o mesmo de qualquer tela.`,
  },
  {
    route: `/`,
    screen: `Início`,
    target: [`mobile-contas`],
    title: `Contas a pagar`,
    text: `As próximas contas do mês, com as atrasadas em vermelho.`,
  },
  {
    route: `/contas`,
    screen: `Contas`,
    click: `contas-aba-all`,
    target: [`contas-lista`],
    title: `Pagar uma conta`,
    text: `Toque no status para marcar como paga e anexar o comprovante. As abas separam pagas, a vencer e atrasadas.`,
  },
  {
    route: `/entradas`,
    screen: `Entradas`,
    target: [`entradas-pessoa`],
    title: `Entradas de cada um`,
    text: `Salário e freelas do mês. Salário todo mês igual? Copie do mês anterior.`,
  },
  {
    route: `/`,
    screen: `Início`,
    target: [`mobile-aviso`],
    title: `Administração completa`,
    text: `Metas, análise, categorias e configurações ficam no computador ou no tablet.`,
  },
  {
    route: `/`,
    screen: `Pronto`,
    title: `Agora é com você ✨`,
    text: `Lance um gasto e pague uma conta para ver como fica. Para usar de verdade com seu par, toque em Sair e entre com o Google.`,
  },
];

function findTarget(names) {
  for (const name of names ?? []) {
    for (const el of document.querySelectorAll(`[data-tour="${name}"]`)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

// Abre toda vez que a pessoa entra: ao chegar pelo link /teste (ou pelo botão
// "Ver demonstração") e a cada vez que abre o app de novo (nova sessão).
// Recarregar a página no meio do uso não abre de novo.
export function shouldAutoStartTutorial() {
  if (enteredDemoNow()) return true;
  try {
    return sessionStorage.getItem(DONE_KEY) !== `1`;
  } catch {
    return true;
  }
}

export function Tutorial() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(shouldAutoStartTutorial);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const [ready, setReady] = useState(false); // alvo do passo já procurado
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);

  const phone = useIsPhone();
  const steps = phone ? MOBILE_STEPS : STEPS;
  const step = steps[index];
  const total = steps.length;

  const close = useCallback(() => {
    setOpen(false);
    try {
      sessionStorage.setItem(DONE_KEY, `1`);
    } catch {}
  }, []);

  useEffect(() => {
    const start = () => {
      setIndex(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_TUTORIAL, start);
    return () => window.removeEventListener(OPEN_TUTORIAL, start);
  }, []);

  // vai para a tela do passo
  useEffect(() => {
    if (open && step?.route && pathname !== step.route) navigate(step.route);
  }, [open, step, pathname, navigate]);

  // procura o alvo (as telas carregam sob demanda, então tenta por até 2,5 s),
  // rola até ele e acompanha rolagem/redimensionamento
  useLayoutEffect(() => {
    if (!open || !step) return;
    if (step.route && pathname !== step.route) return;
    let el = null,
      raf = 0,
      tries = 0,
      poll = 0,
      settle = 0;
    setReady(false);
    const measure = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
      setRect(el ? el.getBoundingClientRect() : null);
    };
    let clicked = !step.click;
    const look = () => {
      // passo que mostra uma aba: clica nela primeiro (espera a tela carregar)
      if (!clicked) {
        const tab = findTarget([step.click]);
        if (tab) {
          tab.click();
          clicked = true;
          poll = setTimeout(look, 150);
          return;
        }
        if (tries++ < 25) {
          poll = setTimeout(look, 100);
          return;
        }
        clicked = true;
      }
      el = step.target ? findTarget(step.target) : null;
      if (step.target && !el && tries++ < 25) {
        poll = setTimeout(look, 100);
        return;
      }
      if (el) {
        el.scrollIntoView({ block: `center`, behavior: `smooth` });
      } else {
        window.scrollTo({ top: 0, behavior: `smooth` });
      }
      measure();
      setReady(true);
      settle = setTimeout(measure, 450);
    };
    look();
    const onMove = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener(`resize`, onMove);
    window.addEventListener(`scroll`, onMove, true);
    return () => {
      clearTimeout(poll);
      clearTimeout(settle);
      cancelAnimationFrame(raf);
      window.removeEventListener(`resize`, onMove);
      window.removeEventListener(`scroll`, onMove, true);
    };
  }, [open, index, step, pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === `Escape`) close();
      if (e.key === `ArrowRight`) setIndex((i) => Math.min(i + 1, total - 1));
      if (e.key === `ArrowLeft`) setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener(`keydown`, onKey);
    return () => window.removeEventListener(`keydown`, onKey);
  }, [open, close, total]);

  if (!open || !step) return null;

  const last = index === total - 1;
  const pad = 8;
  const hole =
    ready && step.target && rect
      ? {
          top: rect.top - pad,
          left: rect.left - pad,
          width: rect.width + pad * 2,
          height: rect.height + pad * 2,
        }
      : null;

  // balão: abaixo do alvo se couber, senão acima; alvo maior que a tela: no rodapé
  const mobile = vw < 640;
  const cardW = Math.min(360, vw - 32);
  const CARD_H = 240; // altura aproximada do balão
  let cardStyle;
  if (!hole) {
    cardStyle = {
      top: `50%`,
      left: `50%`,
      transform: `translate(-50%, -50%)`,
      width: cardW,
    };
  } else {
    const below = hole.top + hole.height + 16;
    const above = hole.top - 16 - CARD_H;
    const left = mobile
      ? 16
      : Math.min(Math.max(16, hole.left), vw - cardW - 16);
    const horiz = mobile ? { left: 16, right: 16 } : { left, width: cardW };
    if (below + CARD_H < vh) cardStyle = { top: below, ...horiz };
    else if (above > 16) cardStyle = { top: above, ...horiz };
    else cardStyle = { bottom: mobile ? 96 : 24, ...horiz };
  }

  return (
    <div
      className="fixed inset-0 z-[100]"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial"
    >
      {/* fundo escuro com "buraco" iluminado no alvo */}
      {hole ? (
        <div
          className="absolute rounded-[26px] pointer-events-none transition-all duration-300 ease-out ring-2 ring-white/80"
          style={{ ...hole, boxShadow: `0 0 0 9999px rgb(11 31 75 / 0.55)` }}
        />
      ) : (
        <div className="absolute inset-0 bg-ink/55 backdrop-blur-[2px]" />
      )}
      {/* bloqueia cliques no app durante o tour */}
      <div className="absolute inset-0" />

      <div
        className="absolute box-strong !bg-white/95 p-5 transition-all duration-300 ease-out"
        style={cardStyle}
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="tag tag-selected">{step.screen}</span>
          <span className="text-[11px] font-semibold text-ink/45">
            {index + 1} de {total}
          </span>
        </div>
        <h2 className="text-lg font-bold tracking-tight mb-1.5">
          {step.title}
        </h2>
        <p className="text-sm text-ink/70 leading-relaxed">{step.text}</p>
        <div className="bar !h-1.5 mt-4 mb-4" aria-hidden="true">
          <div
            className="transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-2">
          {!last && (
            <button
              className="text-sm font-semibold text-ink/50 hover:text-ink mr-auto py-2"
              onClick={close}
            >
              Pular
            </button>
          )}
          {index > 0 && (
            <button
              className={`btn btn-sm ${last ? `mr-auto` : ``}`}
              onClick={() => setIndex(index - 1)}
            >
              Voltar
            </button>
          )}
          <button
            className="btn btn-sm btn-ink"
            onClick={() => (last ? close() : setIndex(index + 1))}
            autoFocus
          >
            {last ? `Começar a explorar` : `Próximo`}
          </button>
        </div>
      </div>
    </div>
  );
}
