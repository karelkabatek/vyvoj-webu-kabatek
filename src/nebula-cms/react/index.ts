import { createElement } from 'react';
import { NebulaProvider } from './NebulaProvider';
import { NebulaAdmin } from './NebulaAdmin';
import type { Nebula } from '../core/nebula';

export { NebulaProvider, useNebula } from './NebulaProvider';
export { NebulaAdmin } from './NebulaAdmin';
export { useEntries } from './hooks';

/** Hotová komponenta pro ostrov v Astro / kořen ve Vite+React. */
export const createNebulaApp = (nebula: Nebula) => () =>
  createElement(NebulaProvider, { nebula }, createElement(NebulaAdmin));
