// Gera o arquivo .env com a configuração do app web do seu projeto Firebase.
// Uso: npm run config:env            (usa o projeto ativo: firebase use)
//      npm run config:env -- APP_ID  (se o projeto tiver mais de um app web)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const appId = process.argv[2];
const args = ["firebase", "apps:sdkconfig", "web", ...(appId ? [appId] : []), "--json"];

let saida;
try {
  saida = execFileSync("npx", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
} catch (e) {
  saida = e.stdout || "";
}
let dados;
try {
  dados = JSON.parse(saida);
} catch {
  console.error("Não consegui ler a resposta do Firebase CLI. Rode antes: npx firebase login e npx firebase use --add");
  process.exit(1);
}
if (dados.status !== "success") {
  console.error("O Firebase CLI recusou:", dados.error || dados);
  console.error("Se o projeto tiver mais de um app web, rode: npx firebase apps:list WEB e depois npm run config:env -- <APP_ID>");
  console.error("Se não tiver nenhum app web, crie com: npx firebase apps:create WEB \"Casal Finanças\"");
  process.exit(1);
}
const c = dados.result.sdkConfig;

// mantém a chave do App Check se já existir no .env
let appCheck = "";
if (existsSync(".env")) {
  const m = readFileSync(".env", "utf8").match(/^VITE_APPCHECK_SITE_KEY=(.*)$/m);
  if (m) appCheck = m[1].trim();
}

const env = `# Gerado por "npm run config:env" (valores públicos do app web do Firebase)
VITE_FIREBASE_API_KEY=${c.apiKey}
VITE_FIREBASE_AUTH_DOMAIN=${c.authDomain}
VITE_FIREBASE_PROJECT_ID=${c.projectId}
VITE_FIREBASE_STORAGE_BUCKET=${c.storageBucket ?? ""}
VITE_FIREBASE_MESSAGING_SENDER_ID=${c.messagingSenderId}
VITE_FIREBASE_APP_ID=${c.appId}
VITE_PUBLIC_URL=https://${c.projectId}.web.app
VITE_APPCHECK_SITE_KEY=${appCheck}
`;
writeFileSync(".env", env);
console.log(`.env criado para o projeto ${c.projectId} (endereço: https://${c.projectId}.web.app)`);
