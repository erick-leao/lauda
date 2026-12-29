import { describe, expect, it } from 'vitest'
import { pageHeightOf, paperFor } from './paper'

describe('paperFor', () => {
  it('usa A4 no Brasil e quando o sistema não diz a região', () => {
    expect(paperFor(['pt-BR', 'en-US']).width).toBe(210)
    expect(paperFor(['en-GB']).width).toBe(210)
    expect(paperFor(['en']).width).toBe(210)
    expect(paperFor([]).width).toBe(210)
  })

  it('usa Carta onde ela é o papel comum, pela primeira região da lista', () => {
    expect(paperFor(['en-US', 'pt-BR']).width).toBe(215.9)
    expect(paperFor(['es', 'es-MX']).width).toBe(215.9)
  })
})

it('pageHeightOf desconta as margens', () => {
  expect(pageHeightOf(paperFor(['pt-BR']))).toBeCloseTo(956, 0)
})
