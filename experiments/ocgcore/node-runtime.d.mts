import type { OcgCore, Scripts } from './core.ts';

export function loadNodeCore(): Promise<OcgCore>;
export function loadScripts(...names: string[]): Promise<Scripts>;
