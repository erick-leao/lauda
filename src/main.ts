import '@/boot/polyfills'
import '@/boot/document'
import '@/boot/window'
import '@/assets/styles/fonts.css'
import '@/assets/styles/main.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#raiz')
