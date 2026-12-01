import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useStore } from "../store/store";

// Tutorial guiado: passa por todas as telas, escurece a tela e ilumina uma
// parte de cada vez com um balão explicando.
// - `route`: tela do passo (o tutorial navega até ela sozinho)
// - `target`: nomes de data-tour="..." (o primeiro visível é usado). Sem alvo,
//   o balão fica no centro.
// - `click`: data-tour de uma aba para clicar antes de mostrar o passo
// Abre sozinho na primeira vez e pelo botão "Tutorial" do menu:
// window.dispatchEvent(new Event(OPEN_TUTORIAL))

export const OPEN_TUTORIAL = `abrir-tutorial`;
const DONE_KEY = `casal-financas-tutorial-visto`;

// Os mesmos passos no computador e no celular: cada alvo lista o nome do
// computador e o do celular (vale o primeiro que estiver visível)
const STEPS = [
  { route: `/`, screen: `Boas-vindas`, title: `Bem-vindo ao Casal Finanças 👋`,
    text: `Vou te mostrar cada parte do app em uns 3 minutos. Use Próximo e Voltar (ou as setas do teclado). Dá para pular e rever quando quiser pelo botão Tutorial do menu.` },
  { route: `/`, screen: `Menu`, target: [`menu`, `menu-mais`], title: `Todas as telas`,
    text: `Painel, Contas, Entradas, Gastos, Cartões, Metas, Análise, Atividade, Lixeira e Configurações. No celular, as telas que não estão na barra de baixo ficam no botão Mais.` },
  { route: `/`, screen: `Mês`, target: [`mes`], title: `Escolha o mês`,
    text: `Todas as telas mostram o mês escolhido aqui. Use as setas para ver meses anteriores ou planejar os próximos.` },
  { route: `/`, screen: `Painel`, target: [`kpis`], title: `Saldo disponível`,
    text: `É o caixa do mês: entradas menos contas menos gastos. As metas não entram aqui. O olho esconde os valores (bom para usar em público), e os botões lançam um gasto ou abrem as contas.` },
  { route: `/`, screen: `Painel`, target: [`orcamento`], title: `Orçamento semanal`,
    text: `O que sobra das entradas depois das contas é dividido pelas semanas do mês. Cada semana mostra quanto já foi gasto e quanto ainda dá, e embaixo aparece quanto cada um gastou.` },
  { route: `/`, screen: `Painel`, target: [`numeros`], title: `Números do mês`,
    text: `Entradas, contas e gastos, com a variação em relação ao mês anterior: seta verde é bom sinal, vermelha pede atenção.` },
  { route: `/`, screen: `Painel`, target: [`categorias`], title: `Gastos por categoria`,
    text: `Para onde foi o dinheiro do mês: essenciais, não essenciais, dívidas, dia a dia, investimento, dízimos e ofertas. O botão Análise abre o detalhe por categoria.` },
  { route: `/`, screen: `Painel`, target: [`meta`], title: `Suas metas`,
    text: `As três metas mais adiantadas, com quanto já foi guardado e o prazo. Ver todas abre a tela de Metas.` },
  { route: `/`, screen: `Painel`, target: [`reserva`], title: `Reserva de emergência`,
    text: `Quantos meses do custo fixo o dinheiro guardado na reserva cobre. O ideal é de 3 a 6 meses.` },
  { route: `/`, screen: `Painel`, target: [`cartoes-resumo`], title: `Cartões`,
    text: `A fatura de cada cartão no mês e quanto do limite já está comprometido.` },
  { route: `/`, screen: `Painel`, target: [`avisos`], title: `Avisos e busca`,
    text: `O sino avisa contas vencendo, atrasadas e limites estourados. Ao lado, a busca (Ctrl+K) encontra qualquer conta, gasto ou tela.` },
  { route: `/`, screen: `Lançar`, target: [`novo-gasto`, `novo-gasto-mobile`], title: `Lançar um gasto`,
    text: `Mercado, lanche, Uber… Este botão lança um gasto de qualquer tela, e ele aparece na hora no celular dos dois.` },
  { route: `/contas`, screen: `Contas`, target: [`contas-resumo`], title: `Resumo das contas`,
    text: `Quantas contas existem no mês, quantas estão pagas, a vencer e atrasadas, e o total do caixa do mês (entradas − contas).` },
  { route: `/contas`, screen: `Contas`, target: [`contas-acoes`], title: `Criar e copiar contas`,
    text: `Busque uma conta, use Clonar mês para copiar as contas de um mês para outro e Nova conta para cadastrar. Contas fixas, parceladas ou só daquele mês.` },
  { route: `/contas`, screen: `Contas`, click: `contas-aba-all`, target: [`contas-lista`], title: `Pagar, lembrar e editar`,
    text: `Clique no status para marcar como paga (e anexar o comprovante). O sino cria um lembrete na agenda do celular, o lápis edita e a lixeira exclui. As abas filtram pagas, a vencer e atrasadas.` },
  { route: `/entradas`, screen: `Entradas`, target: [`entradas-pessoa`], title: `Entradas de cada um`,
    text: `Salários e freelas do mês, separados por pessoa. São eles que definem quanto sobra e a divisão das contas por renda.` },
  { route: `/gastos`, screen: `Gastos`, target: [`titulo`], title: `Gastos do dia a dia`,
    text: `Tudo que foi gasto no mês, por dia, com quem gastou e a categoria. Toque num gasto para editar ou excluir.` },
  { route: `/cartoes`, screen: `Cartões`, target: [`cartoes`, `titulo`], title: `Cartões de crédito`,
    text: `Cadastre os cartões e lance compras parceladas: o app calcula em qual fatura cada parcela cai e cria a conta da fatura sozinho.` },
  { route: `/metas`, screen: `Metas`, target: [`metas-soma`], title: `Resumo das metas`,
    text: `A soma de todas as metas: objetivo, quanto já foi guardado, quanto falta e o progresso geral.` },
  { route: `/metas`, screen: `Metas`, target: [`metas-lista`], title: `Cada meta`,
    text: `Clique numa meta para ver os detalhes. Lá você digita quanto já tem guardado na sua conta para ela, edita o valor e o prazo ou exclui.` },
  { route: `/metas`, screen: `Metas`, target: [`metas-saldos`], title: `Quanto cada um guardou`,
    text: `O total guardado por pessoa e pelo casal. O filtro ao lado mostra só as metas de um de vocês.` },
  { route: `/analise`, screen: `Análise`, target: [`analise-aba`], title: `Análise`,
    text: `Três jeitos de olhar o dinheiro: o resumo do mês, para onde ele foi (por categoria) e a evolução mês a mês.` },
  { route: `/analise`, screen: `Análise`, target: [`analise-conteudo`], title: `Sobra de cada um`,
    text: `Quanto sobra para cada pessoa depois das contas e gastos dela, separando salário e freela.` },
  { route: `/atividade`, screen: `Atividade`, target: [`titulo`], title: `Quem fez o quê`,
    text: `O histórico de tudo que foi lançado, pago, editado ou excluído, e por quem. Bom para conferir o que o outro mudou.` },
  { route: `/lixeira`, screen: `Lixeira`, target: [`titulo`], title: `Lixeira`,
    text: `O que for excluído fica aqui por 30 dias e pode ser restaurado. Depois disso, é apagado de vez.` },
  { route: `/configuracoes`, screen: `Configurações`, target: [`config-lar`], title: `Seu lar`,
    text: `O nome do lar e quem faz parte dele. Usando sozinho? Daqui você gera o código de convite para o seu par entrar.` },
  { route: `/configuracoes`, screen: `Configurações`, target: [`config-cor`], title: `Sua cor`,
    text: `Cada pessoa escolhe a sua cor: ela muda o app inteiro para você e pinta a sua etiqueta nos lançamentos.` },
  { route: `/configuracoes`, screen: `Configurações`, target: [`config-categorias`], title: `Categorias`,
    text: `Escolha em qual grupo cada categoria entra (essenciais, dívidas…), renomeie e desligue as que não usa.` },
  { route: `/configuracoes`, screen: `Configurações`, target: [`config-dados`], title: `Backup e conta`,
    text: `Baixe tudo em planilha (CSV) ou em JSON e, se precisar, exclua a sua conta.` },
  { route: `/`, screen: `Ajuda`, target: [`menu-tutorial`, `menu-mais`], title: `Rever o tutorial`,
    text: `Sempre que quiser, abra Tutorial no menu (no celular, dentro de Mais) para ver este guia de novo.` },
  { route: `/`, screen: `Pronto`, title: `Tudo pronto ✨`,
    text: `Comece lançando as entradas do mês e as contas fixas. Depois é só registrar os gastos do dia a dia.` },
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

const chaveVisto = (uid) => `${DONE_KEY}:${uid}`;
function jaViu(uid) {
  try {
    return localStorage.getItem(chaveVisto(uid)) === `1`;
  } catch {
    return true;
  }
}

export function Tutorial() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { state } = useStore();
  const uid = state.me;
  // abre sozinho na primeira vez desta pessoa neste aparelho
  const [open, setOpen] = useState(() => !jaViu(uid));
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const [ready, setReady] = useState(false); // alvo do passo já procurado
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);

  const steps = STEPS;
  const step = steps[index];
  const total = steps.length;

  const close = useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(chaveVisto(uid), `1`);
    } catch {}
  }, [uid]);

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
          className="absolute rounded-[26px] pointer-events-none transition-[top,left,width,height] duration-300 ease-out ring-2 ring-white/80"
          style={{ ...hole, boxShadow: `0 0 0 9999px rgb(11 31 75 / 0.55)` }}
        />
      ) : (
        <div className="absolute inset-0 bg-ink/55 backdrop-blur-[2px]" />
      )}
      {/* bloqueia cliques no app durante o tour */}
      <div className="absolute inset-0" />

      <div
        className="absolute box-strong !bg-white/95 p-5 transition-[top,left,transform] duration-300 ease-out"
        style={cardStyle}
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="tag tag-selected">{step.screen}</span>
          <span className="text-xs md:text-[11px] font-semibold text-ink/65">
            {index + 1} de {total}
          </span>
        </div>
        <h2 className="text-lg font-bold tracking-tight mb-1.5">
          {step.title}
        </h2>
        <p className="text-sm text-ink/70 leading-relaxed">{step.text}</p>
        <div className="bar !h-1.5 mt-4 mb-4" aria-hidden="true">
          <div
            className="transition-[width] duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-2">
          {!last && (
            <button
              className="text-sm font-semibold text-ink/65 hover:text-ink mr-auto py-2"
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
            {last ? `Começar a usar` : `Próximo`}
          </button>
        </div>
      </div>
    </div>
  );
}
