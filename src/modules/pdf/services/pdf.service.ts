// O PDF é desenhado pelo motor da janela: o programa em Rust grava a folha que está na página (src-tauri/src/pdf.rs).
// No navegador quem grava é a janela de impressão dele.
import { invoke } from '@/services/native/client'
import type { Paper } from '../types/pdf.types'

export const pdfService = {
  /** pergunta onde salvar, a partir da pasta do documento; null se a pessoa desistir */
  choosePath: (title: string, suggestedName: string, folder: string) =>
    invoke<string | null>('escolher', { tipo: 'pdf', titulo: title, nome: suggestedName, pasta: folder }),

  /** grava a folha que está na página e devolve o nome do arquivo */
  write: (path: string, { width, height, marginY, marginX }: Paper) =>
    invoke<string>('exportar_pdf', {
      destino: path,
      papel: { largura: width, altura: height, topo: marginY, lado: marginX },
    }),

  /** abre o PDF que acabou de ser gravado no programa que a pessoa usa */
  openLast: () => invoke('abrir_pdf'),
}
