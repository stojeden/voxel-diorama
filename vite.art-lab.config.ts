import { defineConfig } from 'vite';
import { resolve } from 'node:path';

/** Opt-in build only. The product's index entry and release budgets stay untouched. */
export default defineConfig({
  base:'./',
  resolve:{dedupe:['three']},
  server:{open:false},
  build:{outDir:'dist-art-lab',rolldownOptions:{input:resolve(import.meta.dirname,'art-lab.html')}},
});
