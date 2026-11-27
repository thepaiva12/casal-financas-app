import { createContext, useContext, useState } from "react";
import { monthOf, toISODate } from "../lib/datas";

export const MonthContext = createContext(null);

export function MonthProvider({ children }) {
  let [t, n] = useState(() => monthOf(toISODate(new Date())));
  return (
    <MonthContext.Provider
      value={{
        month: t,
        setMonth: n,
      }}
    >
      {children}
    </MonthContext.Provider>
  );
}

export function useMonth() {
  let e = useContext(MonthContext);
  if (!e) throw Error(`useMonth fora do MonthProvider`);
  return e;
}
