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

Você precisa de:
- uma conta Google;
- o [Node.js](https://nodejs.org) 20 ou mais novo.

### 1. Criar o projeto no Firebase
1. Entre em https://console.firebase.google.com e clique em **Criar projeto**.
2. Escolha um nome, por exemplo `financas-ana-bruno`. O Google Analytics pode ficar desligado.
3. Mantenha o plano **Spark (gratuito)**.

### 2. Ligar o login com Google
Vá em **Authentication › Começar › Google › Ativar**. Escolha o e-mail de suporte e salve.

### 3. Criar o banco de dados
1. Vá em **Firestore Database › Criar banco de dados**.
2. Escolha o local **southamerica-east1 (São Paulo)**.
3. Escolha o **modo de produção**. As regras de segurança do app são enviadas no passo 6.

### 4. Pegar a configuração do app
1. Abra **Configurações do projeto** (a engrenagem) e vá em **Seus apps**.
2. Clique no ícone **Web** (`</>`) e registre o app. Não precisa marcar "Hosting" aqui.
3. Copie os valores de `firebaseConfig`.
4. Na pasta do projeto, faça uma cópia do arquivo de exemplo:

   ```bash
   cp .env.example .env
   ```

5. Abra o `.env` e preencha com os valores copiados:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
6. Em `VITE_PUBLIC_URL`, coloque `https://SEU-PROJETO.web.app`, trocando `SEU-PROJETO` pelo ID do projeto.

> Esses valores são públicos (vão no site de qualquer forma). A segurança fica nas **regras do Firestore** (`firestore.rules`): cada lar só enxerga os próprios dados.

### 5. Conectar o projeto pelo terminal

```bash
npx firebase login
npx firebase use --add
```

O primeiro comando abre o navegador para você entrar com a sua conta Google. No segundo, escolha o projeto que você criou e dê um apelido qualquer, por exemplo `default`.

### 6. Publicar

```bash
npm run deploy
```

Esse comando gera o site e envia **o site, as regras de segurança e os índices** do Firestore. No final aparece o endereço, algo como `https://SEU-PROJETO.web.app`.

### 7. Usar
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
