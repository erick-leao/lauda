import type { MermaidConfig } from 'mermaid'

/** as cores dos ramos, das fatias e das seções; a primeira dá lugar à cor de destaque do app */
export const HUES = ['#0A63D8', '#0F8A6D', '#D07A12', '#8A55D6', '#CC3F6B', '#2A8FB0', '#7C8A1E', '#B8552B']

const NOTE = '#D9A400'

/** mistura duas cores #rrggbb; amount é quanto entra da primeira */
export function mixColors(color: string, base: string, amount: number) {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  const mixed = [1, 3, 5].map((at) => Math.round(channel(color, at) * amount + channel(base, at) * (1 - amount)))
  return '#' + mixed.map((value) => value.toString(16).padStart(2, '0')).join('')
}

const FONT = "Inter, 'Segoe UI', system-ui, sans-serif"

/** no C4 cada tipo de objeto tem a sua letra */
function c4Fonts() {
  const elements = ['system', 'container', 'component'].flatMap((name) => [name, `${name}_db`, `${name}_queue`])
  const names = ['person', ...elements].flatMap((name) => [name, `external_${name}`])
  return Object.fromEntries(
    names.flatMap((name) => [
      [`${name}FontFamily`, FONT],
      [`${name}FontSize`, 15],
    ]),
  )
}

export function mermaidConfig(dark: boolean, accent: string): MermaidConfig {
  const card = dark ? '#2c2c2f' : '#ffffff'
  const ink = dark ? '#f2f2f5' : '#1d1d1f'
  const line = dark ? '#8b8b93' : '#8a8f9b'
  const stripe = dark ? '#28282b' : '#f7f8fa'
  const section = dark ? '#ffffff08' : '#1d1d1f06'
  const deep = dark ? '#1f1f22' : '#ffffff'
  const fill = (color: string) => mixColors(color, deep, dark ? 0.32 : 0.12)
  const border = (color: string) => mixColors(color, '#ffffff', dark ? 0.7 : 0.6)

  const themeVariables: Record<string, unknown> = {
    darkMode: dark,
    fontSize: '15px',
    background: card,
    primaryColor: fill(accent),
    primaryTextColor: ink,
    primaryBorderColor: border(accent),
    secondaryColor: card,
    secondaryTextColor: ink,
    tertiaryColor: card,
    tertiaryTextColor: ink,
    tertiaryBorderColor: border(accent),
    lineColor: line,
    textColor: ink,
    titleColor: ink,
    edgeLabelBackground: card,
    mainBkg: fill(accent),
    nodeBorder: border(accent),
    nodeTextColor: ink,
    clusterBkg: dark ? '#ffffff0a' : '#1d1d1f08',
    clusterBorder: dark ? '#ffffff24' : '#1d1d1f1f',
    // sequência
    actorBkg: fill(accent),
    actorBorder: border(accent),
    actorTextColor: ink,
    actorLineColor: dark ? '#5a5a60' : '#c9ccd4',
    signalColor: line,
    signalTextColor: ink,
    labelBoxBkgColor: card,
    labelBoxBorderColor: line,
    labelTextColor: ink,
    loopTextColor: ink,
    noteBkgColor: fill(NOTE),
    noteTextColor: ink,
    noteBorderColor: border(NOTE),
    activationBkgColor: fill(accent),
    activationBorderColor: border(accent),
    sequenceNumberColor: card,
    // estados
    transitionColor: line,
    transitionLabelColor: ink,
    stateLabelColor: ink,
    stateBkg: fill(accent),
    labelColor: ink,
    specialStateColor: ink,
    innerEndBackground: ink,
    compositeBackground: card,
    altBackground: card,
    compositeTitleBackground: card,
    // classes e entidades
    classText: ink,
    attributeBackgroundColorOdd: card,
    attributeBackgroundColorEven: stripe,
    rowOdd: card,
    rowEven: stripe,
    // cronograma
    sectionBkgColor: section,
    sectionBkgColor2: section,
    altSectionBkgColor: 'transparent',
    gridColor: dark ? '#48484d' : '#dfe1e6',
    taskBkgColor: fill(accent),
    taskBorderColor: border(accent),
    taskTextColor: ink,
    taskTextDarkColor: ink,
    taskTextOutsideColor: ink,
    taskTextLightColor: ink,
    todayLineColor: '#e0372c',
    // pizza
    pieStrokeColor: card,
    pieOuterStrokeWidth: '0px',
    pieStrokeWidth: '3px',
    pieOpacity: 1,
    pieSectionTextColor: '#ffffff',
    pieSectionTextSize: '14px',
    pieLegendTextColor: ink,
    pieLegendTextSize: '14px',
    pieTitleTextColor: ink,
  }
  const hues = [accent, ...HUES.slice(1)]
  for (let i = 0; i < 12; i++) {
    const hue = hues[i % hues.length]
    themeVariables[`pie${i + 1}`] = mixColors(hue, deep, 0.86)
    themeVariables[`cScale${i}`] = fill(hue)
    themeVariables[`cScaleLabel${i}`] = ink
    themeVariables[`cScaleInv${i}`] = border(hue)
    themeVariables[`cScalePeer${i}`] = border(hue)
  }

  return {
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    htmlLabels: false,
    theme: 'base',
    look: 'classic',
    layout: 'dagre',
    fontFamily: FONT,
    themeVariables,
    themeCSS: '.node text,.actor tspan,.actor{font-weight:550}.edgeLabel text,.messageText{font-weight:450}',
    flowchart: {
      htmlLabels: false,
      curve: 'basis',
      padding: 10,
      nodeSpacing: 34,
      rankSpacing: 30,
      diagramPadding: 4,
      minNodeWidth: 0,
      stepNumbers: true,
      subGraphTitleMargin: { top: 5, bottom: 6 },
    },
    sequence: {
      mirrorActors: false,
      actorMargin: 70,
      messageMargin: 42,
      height: 52,
      width: 150,
      boxMargin: 12,
      diagramMarginX: 24,
      diagramMarginY: 14,
    },
    state: { padding: 12, nodeSpacing: 50, rankSpacing: 56, minNodeWidth: 0 },
    class: { padding: 14, nodeSpacing: 56, rankSpacing: 64 },
    er: { nodeSpacing: 90, rankSpacing: 130 },
    mindmap: { padding: 14, maxNodeWidth: 220 },
    gantt: {
      useWidth: 860,
      barHeight: 30,
      barGap: 9,
      topPadding: 44,
      fontSize: 13,
      sectionFontSize: 13,
      leftPadding: 110,
      gridLineStartPadding: 30,
    },
    c4: { ...c4Fonts(), width: 200, c4ShapeMargin: 48, c4ShapePadding: 18 },
    timeline: { padding: 24, disableMulticolor: false },
  } as MermaidConfig
}
