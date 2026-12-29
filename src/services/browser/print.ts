/** o tempo para o navegador terminar de ler a página depois de avisar que acabou */
const SETTLE = 1000

/** abre a janela de impressão, em que dá para salvar em PDF, e espera ela fechar */
export const printPage = () =>
  new Promise<void>((resolve) => {
    window.addEventListener('afterprint', () => setTimeout(resolve, SETTLE), { once: true })
    window.print()
  })
