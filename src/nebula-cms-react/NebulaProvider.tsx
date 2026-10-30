import { createContext, useContext, type ReactNode } from 'react';
import type { Nebula } from '../nebula-cms-core/nebula';

const Ctx = createContext<Nebula | null>(null);

export function NebulaProvider({ nebula, children }: { nebula: Nebula; children: ReactNode }) {
  return <Ctx.Provider value={nebula}>{children}</Ctx.Provider>;
}
export function useNebula(): Nebula {
  const n = useContext(Ctx);
  if (!n) throw new Error('useNebula musí být uvnitř <NebulaProvider>');
  return n;
}
