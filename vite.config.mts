import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // caminhos relativos: a janela carrega a interface de dentro do programa, sem servidor
  base: './',
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'dist',
    // os motores de cada sistema: WebView2 no Windows, WebKit do macOS 13 no Mac e WebKitGTK no Linux
    target: ['chrome111', 'safari16.4'],
    chunkSizeWarningLimit: 3000,
  },
  server: { port: 5180, strictPort: true },
  test: { environment: 'happy-dom', include: ['{src,vscode/src}/**/*.spec.ts'], setupFiles: ['testes/preparar.ts'] },
})
