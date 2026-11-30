import { CenteredScreen } from "../auth/telas";
import { firebaseConfigured } from "../firebase";
import { FirebaseStore } from "./FirebaseStore";

// Os dados vêm sempre do Firebase (nuvem). Sem o .env, mostra como configurar.
export function StoreProvider({ children }) {
  if (!firebaseConfigured)
    return (
      <CenteredScreen>
        <div className="box-strong p-6">
          <h1 className="text-xl font-bold mb-2">Falta configurar o Firebase</h1>
          <p className="text-sm mb-3">
            O app precisa de um projeto Firebase para guardar os dados. Copie o
            arquivo <code>.env.example</code> para <code>.env</code>, preencha
            com os dados do seu projeto e gere o app de novo.
          </p>
          <p className="text-sm">
            O passo a passo completo está no <b>README</b> do repositório.
          </p>
        </div>
      </CenteredScreen>
    );
  return <FirebaseStore>{children}</FirebaseStore>;
}
