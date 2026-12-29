// A entrada do Lauda dentro do VS Code. Quem abre esta página é a extensão, em vscode/.
import '@/boot/vscode'
import '@/boot/document'
import '@/assets/styles/fonts.css'
import '@/assets/styles/main.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import VsCodeApp from './VsCodeApp.vue'

createApp(VsCodeApp).use(createPinia()).mount('#raiz')
