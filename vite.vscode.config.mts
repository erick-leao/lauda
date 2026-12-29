// As duas partes da extensão do VS Code: a página (src/vscode.ts) e o que roda no VS Code (vscode/src/extension.ts).
//   vite build -c vite.vscode.config.mts --mode page
//   vite build -c vite.vscode.config.mts --mode extension
import { defineConfig, type UserConfig } from 'vite'
import app from './vite.config.mts'

/** a extensão escreve o HTML, então os dois arquivos de entrada têm nome fixo */
const page: UserConfig = {
  base: app.base,
  plugins: app.plugins,
  resolve: app.resolve,
  publicDir: false,
  build: {
    outDir: 'vscode/dist/page',
    target: 'chrome122',
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      input: 'src/vscode.ts',
      output: {
        entryFileNames: 'lauda.js',
        assetFileNames: ({ names }) => (names[0]?.endsWith('.css') ? 'lauda.css' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
}

const extension: UserConfig = {
  resolve: app.resolve,
  publicDir: false,
  build: {
    outDir: 'vscode/dist',
    // a página já está em dist/page
    emptyOutDir: false,
    target: 'node20',
    lib: { entry: 'vscode/src/extension.ts', formats: ['cjs'], fileName: () => 'extension.js' },
    rollupOptions: { external: ['vscode'] },
  },
}

export default defineConfig(({ mode }) => (mode === 'extension' ? extension : page))
