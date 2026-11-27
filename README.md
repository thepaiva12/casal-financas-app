# Casal Finanças

*Desenvolvido por **Genesis Tech Labs**.*

Um app para o casal organizar as finanças juntos: entradas, contas do mês, gastos do dia a dia, metas e limites. Tudo é atualizado em tempo real nos dois celulares.

Funciona no navegador e pode ser instalado na tela inicial do celular (PWA). Cada casal hospeda **a própria cópia** no Firebase, no plano gratuito, e os dados ficam só no projeto de vocês.

![Painel](docs/painel.png)

<p align="center"><img src="docs/celular.png" width="280" alt="App no celular"></p>

## O que o app faz

- **No celular, só o essencial:** caixa do mês, lançar gasto, contas a pagar e entradas. A administração completa fica no computador ou tablet.
- **Painel:**
  - entradas, contas, gastos e quanto está disponível no mês;
  - um gráfico para onde foi o dinheiro;
  - o orçamento semanal: quanto dá para gastar por semana e quanto já foi gasto em cada uma.
- **Contas:**
  - contas fixas, parceladas ou avulsas;
  - abas Todas, Pagas, A vencer e Atrasadas;
  - comprovante e lembrete na agenda;
  - o "Total caixa do mês".
- **Divisão do casal:**
  - cada conta pode ser de uma pessoa ou dos dois;
  - a divisão pode ser meio a meio, proporcional ao salário ou em valores fixos.
- **Entradas:** salário e freela de cada um, e quanto sobra para cada pessoa.
- **Gastos do dia a dia:**
  - pessoais ou da casa;
  - importação de extrato do banco (CSV ou OFX).
- **Metas:** guardar dinheiro, usar na compra e acompanhar o prazo.
- **Cartão de crédito:**
  - cadastro com dia de fechamento, vencimento e limite;
  - compras à vista ou parceladas (até 24×), que caem na fatura certa;
  - a fatura de cada mês vira uma conta, que entra no caixa e pode ser marcada como paga;
  - limite comprometido e livre.
- **Saúde financeira:**
  - **reserva de emergência:** quantos meses do custo fixo o dinheiro guardado cobre (recomendado: 3 a 6);
  - **regra do orçamento:** 50/30/20 (necessidades, desejos e futuro) ou 50/20/20/10 (com 10% para dízimos e ofertas), escolhida em Configurações.
- **Histórico e lixeira:** quem fez cada alteração e quando. O que for apagado pode ser restaurado por 30 dias.
- **Visual:**
  - tema Azul, Rosa, Preto ou Lilás, que cada pessoa escolhe para si;
  - layout para celular e computador;
  - modo demonstração com tutorial guiado.

![Contas](docs/contas.png)

## Ver funcionando antes de configurar

```bash
git clone https://github.com/thepaiva12/casal-financas-app.git
cd casal-financas-app
npm install
npm run dev
```

Abra o endereço que aparecer, normalmente http://localhost:5173. Sem configuração do Firebase, o app abre no **modo demonstração**: os dados de exemplo ficam só no navegador e nada vai para a nuvem.

## Publicar a sua versão (cerca de 15 minutos)

> **Usando uma IA (Claude Code, Codex, Cursor…)?** Peça: *"Siga o AGENTS.md e publique este app no meu Firebase"*. O arquivo [AGENTS.md](AGENTS.md) tem o passo a passo exato para a IA. Ela só vai pedir a sua ajuda em duas coisas: entrar com a sua conta Google e ligar o login com Google no site do Firebase.

### O que precisa estar funcionando no final

| # | Item | Onde | Como conferir |
|---|---|---|---|
| 1 | Projeto Firebase no plano gratuito (Spark) | console.firebase.google.com | o projeto aparece na lista |
| 2 | App **Web** registrado no projeto | Configurações do projeto › Seus apps | `npx firebase apps:list WEB` mostra 1 app |
| 3 | Banco **Firestore** criado (modo produção, região São Paulo) | Firestore Database | `npx firebase firestore:databases:list` mostra `(default)` |
| 4 | Login com **Google** ativado | Authentication › Método de login | o Google aparece como "Ativado" |
| 5 | Arquivo **`.env`** preenchido | pasta do projeto | `npm run config:env` cria sozinho |
| 6 | **Regras e índices** do Firestore publicados | `npm run deploy` | Firestore › Regras mostra o texto do `firestore.rules` |
| 7 | **Site** publicado | `npm run deploy` | `https://SEU-PROJETO.web.app` abre a tela de login |

Você precisa de:
- uma conta Google;
- o [Node.js](https://nodejs.org) 20 ou mais novo;
- o projeto baixado com `git clone` e `npm install` (veja acima).

### Caminho A: pelo terminal (recomendado)

Troque `meu-casal-financas` por um ID único: só letras minúsculas, números e hífen, de 6 a 30 caracteres. Ele vira o endereço do site: `https://meu-casal-financas.web.app`.

```bash
# 1. Entrar com a sua conta Google (abre o navegador)
npx firebase login

# 2. Criar o projeto e deixá-lo como o projeto ativo desta pasta
npx firebase projects:create meu-casal-financas --display-name "Casal Finanças"
npx firebase use meu-casal-financas

# 3. Registrar o app web
npx firebase apps:create WEB "Casal Finanças"

# 4. Criar o banco de dados em São Paulo
npx firebase firestore:databases:create "(default)" --location southamerica-east1

# 5. Gerar o .env com a configuração do app
npm run config:env
```

**6. Ligar o login com Google (só dá para fazer no site):**
1. Abra `https://console.firebase.google.com/project/meu-casal-financas/authentication/providers`.
2. Clique em **Começar**, se aparecer.
3. Clique em **Google › Ativar**, escolha o e-mail de suporte do projeto e clique em **Salvar**.

```bash
# 7. Publicar site, regras de segurança e índices
npm run deploy
```

Pronto: abra `https://meu-casal-financas.web.app`.

### Caminho B: pelo site do Firebase

1. **Projeto:** em https://console.firebase.google.com, clique em **Criar projeto**. O Google Analytics pode ficar desligado. Mantenha o plano **Spark (gratuito)**.
2. **Login com Google:** em **Authentication › Começar › Google › Ativar**, escolha o e-mail de suporte e salve.
3. **Banco:** em **Firestore Database › Criar banco de dados**, escolha a região **southamerica-east1 (São Paulo)** e o **modo de produção**. As regras do app são enviadas no passo 6.
4. **App web:** em **Configurações do projeto › Seus apps**, clique no ícone **Web** (`</>`) e registre o app. Não precisa marcar "Hosting" aqui.
5. **Conectar a pasta ao projeto e gerar o `.env`:**

   ```bash
   npx firebase login
   npx firebase use --add
   npm run config:env
   ```

   No `use --add`, escolha o projeto e dê um apelido, por exemplo `default`. Se preferir fazer o `.env` à mão, copie o `.env.example` e preencha com os valores de `firebaseConfig` que aparecem em **Seus apps**.
6. **Publicar:** rode `npm run deploy`.

> Os valores do `.env` são públicos: vão no site de qualquer forma. A segurança fica nas **regras do Firestore** (`firestore.rules`), que fazem cada lar enxergar só os próprios dados. Por isso o passo de publicar as regras (`npm run deploy`) é obrigatório.

### Conferir se ficou tudo funcionando

1. Abra o endereço do site e clique em **Entrar com Google**. Deve abrir a janela do Google e voltar para o app.
2. Na tela **"Como você quer ser chamado(a)"**, escreva seu nome e, em **Começar**, dê um nome ao lar.
3. Lance uma entrada e um gasto. Os valores devem aparecer no painel.
4. Abra o mesmo endereço em outro aparelho, com a mesma conta. Os dados aparecem lá em tempo real.

### Problemas comuns

| O que aparece | Causa | Como resolver |
|---|---|---|
| `auth/configuration-not-found` ou `auth/operation-not-allowed` ao entrar | o login com Google não foi ativado | faça o passo de ativar o Google em Authentication |
| `auth/unauthorized-domain` | o app está aberto num endereço que não é o `web.app` nem o `firebaseapp.com` (ex.: domínio próprio) | adicione o endereço em **Authentication › Configurações › Domínios autorizados** |
| Faixa vermelha "O servidor recusou a alteração" | as regras do Firestore não foram publicadas ou estão desatualizadas | rode `npm run deploy:regras` |
| "Carregando…" sem fim ou erro de banco | o Firestore não foi criado | crie o banco (passo 4 do Caminho A ou passo 3 do Caminho B) |
| O app abre em **modo demonstração** no site publicado | o `.env` estava vazio quando o site foi gerado | rode `npm run config:env` e depois `npm run deploy` |
| `npm run config:env` diz que há mais de um app web | o projeto tem vários apps web | rode `npx firebase apps:list WEB` e depois `npm run config:env -- ID_DO_APP` |
| `projects:create` falha | o ID já existe ou a conta atingiu o limite de projetos | escolha outro ID, ou crie pelo site e use `npx firebase use --add` |
| O celular continua na versão antiga | cópia guardada do app | feche e abra o app; ele se atualiza sozinho |

### Usar no dia a dia
1. Abra o endereço no celular e entre com o Google. O app cria o seu lar.
2. Em **Configurações › Perfil do lar › Adicionar**, gere um convite e mande para o seu par. O convite vale 48 horas.
3. No celular, use **Adicionar à tela inicial** para instalar o app (Safari no iPhone, Chrome no Android).

## Atualizar para uma versão nova

```bash
git pull
npm install
npm run deploy
```

Os celulares pegam a versão nova sozinhos na próxima vez que o app abrir.

## Opcional

### Domínio próprio
1. Em **Hosting › Adicionar domínio personalizado**, siga os passos para apontar o seu domínio.
2. Em **Authentication › Configurações › Domínios autorizados**, adicione o mesmo domínio.
3. Troque o `VITE_PUBLIC_URL` no `.env` e rode `npm run deploy` de novo.

### App Check (proteção extra contra uso automatizado)
1. No Google Cloud do seu projeto, ative a API **reCAPTCHA Enterprise**. Depois crie uma chave do tipo **Web** com os seus domínios (`SEU-PROJETO.web.app`, `SEU-PROJETO.firebaseapp.com` e `localhost`).
2. No Firebase, vá em **App Check › Apps** e registre o app web com **reCAPTCHA Enterprise**, usando essa chave.
3. Coloque a chave em `VITE_APPCHECK_SITE_KEY` no `.env` e rode `npm run deploy`.
4. Espere um ou dois dias. Se as métricas do App Check mostrarem quase tudo verificado, clique em **Aplicar** no Firestore e no Authentication.

## Custos
O plano gratuito do Firebase (Spark) cobre com folga o uso de um casal. São usados apenas:
- Hosting;
- Authentication;
- Firestore.

Não há servidor próprio nem Cloud Functions.

## Para quem quer mexer no código

| Comando | O que faz |
|---|---|
| `npm run dev` | abre o app local; acrescente `/teste` no endereço para o modo demonstração |
| `npm test` | testes dos cálculos (vitest) |
| `npm run build` | gera o site em `dist/` |
| `npm run deploy` | gera e publica site, regras e índices |
| `npm run deploy:site` | publica só o site |
| `npm run deploy:regras` | publica só as regras e os índices do Firestore |
| `npm run config:env` | gera o `.env` a partir do projeto Firebase ativo |
| `npm run emuladores` | liga login e banco locais (emuladores do Firebase) |
| `npm run dev:emulador` | abre o app usando os emuladores |

**Testar sem criar projeto no Firebase (emuladores):** em um terminal rode `npm run emuladores` (precisa de Java 11 ou mais novo); em outro, `npm run dev:emulador`. O login Google e o banco passam a ser locais, com as mesmas regras de segurança. No login, clique em "Add new account" e invente um e-mail e um nome. Para simular o casal, abra uma segunda janela anônima. O painel dos emuladores fica em http://localhost:4000.

**Estrutura:**
- `src/pages/`: uma tela por arquivo.
- `src/store/`: estado, seja Firebase ou modo demonstração.
- `src/lib/`: regras puras de cálculo, datas, dinheiro e Firestore.
- `src/features/`: avisos, limites, extrato e copiar mês.
- `src/components/ui.jsx`: as peças reutilizadas.

**Stack:** Vite, React 19, React Router 7, Firebase 12 (Auth e Firestore), Tailwind CSS 4, vite-plugin-pwa e ícones Lucide.

**Convenções:**
- Valores são sempre guardados em **centavos** (`amountCents`).
- Datas são texto no formato `AAAA-MM-DD`.
- As cores ficam como tokens no topo de `src/index.css`.

## Licença
[AGPL-3.0](LICENSE). Você pode usar, modificar e hospedar à vontade. Se publicar uma versão modificada para outras pessoas usarem, precisa disponibilizar o código dela também.

---
Desenvolvido por **Genesis Tech Labs**.
