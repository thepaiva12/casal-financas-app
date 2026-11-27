# Guia para assistentes de IA (Claude Code, Codex, Cursor…)

Este arquivo diz o que fazer para **publicar o Casal Finanças no Firebase da pessoa** e deixar tudo funcionando. Fale com a pessoa em português do Brasil, de forma simples.

O app é uma PWA (Vite + React) **sem servidor próprio**: Firebase Hosting + Authentication (Google) + Firestore. A segurança está toda em `firestore.rules`, por isso publicar as regras é obrigatório.

## Antes de começar
- Confira `node -v`: precisa ser 20 ou mais novo.
- Rode `npm install` (o `firebase-tools` já vem como dependência: use sempre `npx firebase …`).
- Pergunte à pessoa:
  1. Ela já tem um projeto Firebase para o app, ou você deve criar um novo?
  2. Se for criar: qual ID usar? São de 6 a 30 caracteres, só minúsculas, números e hífen, e o ID vira o endereço `https://ID.web.app`.

## Passo a passo

Cada passo tem uma **verificação**. Só avance quando ela passar.

1. **Login no Firebase CLI**: `npx firebase login`. Isso abre o navegador, e **quem entra é a pessoa**: nunca digite senha nem códigos dela.
   - Verificação: `npx firebase login:list` mostra a conta.

2. **Projeto**
   - Projeto novo: `npx firebase projects:create ID --display-name "Casal Finanças"`.
   - Depois, em qualquer caso: `npx firebase use ID`. Isso grava o `.firebaserc`, que fica fora do git.
   - Verificação: `npx firebase use` mostra o ID.

3. **App web**
   - Veja os que existem: `npx firebase apps:list WEB`.
   - Se não houver nenhum: `npx firebase apps:create WEB "Casal Finanças"`.
   - Verificação: `apps:list WEB` mostra 1 app.

4. **Banco Firestore**
   - Veja se já existe: `npx firebase firestore:databases:list`.
   - Se não houver `(default)`: `npx firebase firestore:databases:create "(default)" --location southamerica-east1`. Pergunte antes se a pessoa prefere outra região, porque **a região não pode ser trocada depois**.
   - Verificação: `firestore:databases:list` mostra `(default)`.

5. **`.env`**: `npm run config:env`. Se houver mais de um app web, use `npm run config:env -- APP_ID`.
   - Verificação: o `.env` tem `VITE_FIREBASE_PROJECT_ID=ID` e `VITE_PUBLIC_URL=https://ID.web.app`.
   - Não faça commit do `.env`: ele já está no `.gitignore`.

6. **Login com Google (a pessoa faz no site)**: não há comando de CLI para isso. Peça à pessoa:
   1. Abrir `https://console.firebase.google.com/project/ID/authentication/providers`.
   2. Clicar em **Começar**, se aparecer.
   3. Clicar em **Google › Ativar**, escolher o e-mail de suporte e **Salvar**.

   Espere ela confirmar. Não ative por ela nem aceite termos em nome dela.

7. **Testes e build**: `npm test` (todos devem passar) e `npm run build`.

8. **Publicar**: `npm run deploy`. Isso envia hosting + regras + índices do Firestore.
   - Verificação: a saída termina com `Deploy complete!` e mostra `Hosting URL: https://ID.web.app`.

9. **Conferência final** (com a pessoa):
   - Abrir `https://ID.web.app`. Deve aparecer **Entrar com Google**, e não o modo demonstração. Se aparecer a demonstração, o `.env` estava vazio no build: refaça os passos 5 e 8.
   - Pedir para ela entrar, escolher o nome e criar o lar.
   - Se der erro, consulte a tabela **Problemas comuns** no README.

## Opcionais (só se a pessoa pedir)
- **Domínio próprio:**
  1. Hosting › Adicionar domínio personalizado (a pessoa mexe no DNS dela).
  2. Authentication › Configurações › Domínios autorizados.
  3. Trocar `VITE_PUBLIC_URL` e rodar `npm run deploy`.
- **App Check:** veja a seção no README.
  - Envolve ativar a API reCAPTCHA Enterprise e aceitar os termos do Google Cloud, então peça confirmação.
  - Só sugira clicar em "Aplicar (Enforce)" depois de 1 ou 2 dias com quase 100% das requisições verificadas.

## Regras para a IA
- Nunca coloque chaves secretas no código nem no `.env`. Os valores do `.env` são a config pública do app web.
- Não mude `firestore.rules` para "liberar" um erro de permissão. Erro de permissão quase sempre é regra não publicada (rode `npm run deploy:regras`) ou banco/login não criados.
- Não ative planos pagos (Blaze) nem serviços extras. O app funciona no plano gratuito.
- Para testar sem projeto real, use os emuladores: `npm run emuladores` + `npm run dev:emulador`.

## Mexendo no código
- Telas em `src/pages/`, estado em `src/store/`, cálculos puros em `src/lib/` (com testes em `tests/`).
- Valores sempre em centavos (`amountCents`). Datas como texto `AAAA-MM-DD`.
- Cartão: compras ficam em `cardPurchases` e a fatura de cada mês é uma conta automática (`billOccurrences` com id `fatura_<cartão>_<mês>`). Ao criar uma coleção nova, inclua em `firestore.rules` e publique as regras antes do app.
- Cores só pelos tokens de `src/index.css`. Os temas são `azul`, `rosa`, `preto` e `lilas`, e a lista também está em `firestore.rules`.
- O tutorial usa atributos `data-tour="..."`. Mantenha esses atributos ao mudar o layout.
- Antes de publicar: `npm test` e `npm run build`.
