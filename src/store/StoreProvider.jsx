import { useLocalStore } from "../lib/demo";
import { DemoStore } from "./DemoStore";
import { FirebaseStore } from "./FirebaseStore";

// Escolhe a fonte dos dados: modo de teste (local) ou Firebase (nuvem)
export function StoreProvider({ children }) {
  return useLocalStore() ? (
    <DemoStore>{children}</DemoStore>
  ) : (
    <FirebaseStore>{children}</FirebaseStore>
  );
}
