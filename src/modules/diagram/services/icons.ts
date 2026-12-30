/** os ícones das ações, desenhados num quadro de 24 por 20 */
export const ACTION_ICONS = {
  text: 'M6 5V3.5h12V5M12 3.5v13M9.5 16.5h5',
  copy: 'M8 6.5h10v10H8zM15 6.5v-3H5v10h3',
  remove: 'M5 5.5h14M9.5 5.5v-2h5v2M7 5.5l.8 11h8.4l.8-11M10.5 9v4.5M13.5 9v4.5',
  flip: 'M5 7h14l-3-3M19 13H5l3 3',
  up: 'M12 16V4M7 8.5L12 4l5 4.5',
  down: 'M12 4v12M7 11.5l5 4.5 5-4.5',
  left: 'M19 10H5M9.5 5L5 10l4.5 5',
  right: 'M5 10h14M14.5 5l4.5 5-4.5 5',
  link: 'M10 12.5l4-5M8.5 9.5L6.3 12.2a3 3 0 0 0 4.6 3.8l1.6-1.9M15.5 10.5l2.2-2.7A3 3 0 0 0 13.1 4l-1.6 1.9',
  group:
    'M2.5 5.5a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2zM6 8.5h5v4.5H6zM13.5 8.5h4.5v4.5h-4.5z',
  unfold: 'M4 4h16v12H4zM8.5 10h7M12 6.5v7',
  fold: 'M4 4h16v12H4zM8.5 10h7',
  ungroup: 'M3 4h4M10 4h4M17 4h4v3M21 10v3M21 16h-4M14 16h-4M7 16H3v-3M3 10V7',
  play: 'M3 6.5h5M2 10h6M3 13.5h5M12 5l8.5 5-8.5 5z',
  plus: 'M12 4v12M6 10h12',
  fields: 'M9 5h11M9 10h11M9 15h11M4.5 5h.01M4.5 10h.01M4.5 15h.01',
  more: 'M6.7 10a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM13.2 10a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM19.7 10a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z',
  /** os objetos que são uma imagem ou um ícone, que só o código sabe criar */
  image: 'M3 3.5h18v13H3zM3 13.5l5-5 4 4 2.5-2.5 6.5 6M16 7h.01',
  /** um objeto aberto em partes */
  inside: 'M2 5.500V3.500h6M22 5.500V3.500h-6M2 14.500v2h6M22 14.500v2h-6M6 7.500h5v5H6zM13.500 7.500h5v5h-5z',
  open: 'M10 4.500H5.500v11h13V12M13.500 3.500h5v5M18 4l-7 7',
  star: 'M12 2.5l2.3 5 5.2.6-3.9 3.6 1.1 5.3L12 14.3 7.3 17l1.1-5.3L4.5 8.1l5.2-.6z',
  shape: 'M2 4h20v12H2z',
}

/** a cor de cada formato na lista de objetos; os outros usam a cor do app */
const SHAPE_COLORS: Record<string, string> = {
  stadium: '#0F9170',
  circle: '#0F9170',
  start: '#0F9170',
  end: '#0F9170',
  actor: '#0F9170',
  diamond: '#D98A00',
  choice: '#D98A00',
  cyl: '#8A55D6',
  para: '#1B8FB5',
  hex: '#CC3F6B',
  flag: '#7c8491',
  sub: '#7c8491',
  Person: '#0F9170',
  SystemDb: '#8A55D6',
  ContainerDb: '#8A55D6',
  ComponentDb: '#8A55D6',
  SystemQueue: '#1B8FB5',
  ContainerQueue: '#1B8FB5',
  ComponentQueue: '#1B8FB5',
}
export const shapeColor = (shape: string) => SHAPE_COLORS[shape] ?? 'var(--act)'
