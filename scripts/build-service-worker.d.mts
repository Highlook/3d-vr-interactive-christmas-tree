export interface StaticPrecache {
  assets: string[];
  fonts: string[];
}
export const TEMPLATE_PATH: string;
export function collectStaticFiles(distDir: string): StaticPrecache;
export function renderStaticWorker(input: StaticPrecache & { revision: string }): string;
export function buildStaticWorker(distDir: string): StaticPrecache & { revision: string };
