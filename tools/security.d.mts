import type { Plugin } from 'vite';
export function cspFor(importMapHash: string): string;
export function security(opts: { root: string; base: string }): Plugin;
