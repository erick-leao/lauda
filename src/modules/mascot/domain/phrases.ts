// O que o Laudinho diz, no idioma do app.
import { t } from '@/config/i18n'
import type { MascotVersion } from '@/types/mascot.types'

const PHRASES = {
  morning: [t('Bom dia! Página em branco e café quente.'), t('Bom dia! Por onde a gente começa?')],
  afternoon: [t('Boa tarde! Bora escrever?'), t('Boa tarde! Guardei o seu lugar.')],
  evening: [t('Boa noite! As melhores ideias chegam tarde.'), t('Boa noite! Só mais um parágrafo?')],
  arrival: [
    t('Olá! Estava com saudade.'),
    t('Bora escrever?'),
    t('Oba, você voltou!'),
    t('Que pasta boa! Já li tudo. Mentira, li os títulos.'),
  ],
  writing: [
    t('Esse material está ficando legal, hein?'),
    t('Gostei dessa parte!'),
    t('Continua, eu quero saber o final.'),
    t('Minhas mãos cansaram só de acompanhar.'),
    t('Isso merece um título.'),
    t('Você digita rápido!'),
    t('Um parágrafo de cada vez. A gente chega lá.'),
    t('Eu leria isso até o fim.'),
  ],
  anytime: [
    t('Quanto menos #, maior o título. Vai entender.'),
    t('Já bebeu água hoje?'),
    t('Eu também acho que falta uma vírgula. Brincadeira!'),
    t('Se travar, comece por uma lista.'),
    t('Pode me pegar pela mão. Eu não mordo.'),
    t('Está quieto aqui. Gostei.'),
  ],
  code: [t('Agora sim, meu lado nerd.'), t('Deste lado da folha, toda letra tem a mesma largura.')],
  task: [t('Menos uma!'), t('Concluída! Dá até gosto de marcar.')],
  pdf: [t('Prontinho! Ficou bonito no papel.'), t('PDF saindo! Capricha na entrega.')],
  dizzy: [t('Ui… está tudo em itálico.'), t('De novo! De novo! Não, espera…')],
  place: [t('Gostei daqui. Boa vista para o texto.'), t('Vou ficar por aqui, então.')],
  back: [t('Voltou! Nem vi o tempo passar.'), t('Eu não estava dormindo. Estava revisando.')],
}
export type Topic = keyof typeof PHRASES

/** o que só uma das versões pode dizer */
const OWN: Record<MascotVersion, string[]> = {
  sheet: [t('Minha margem é em L. De Lauda e de lindo.')],
  creature: [t('Sabia que # é título? Eu uso um no rabo.')],
}

const last = new Map<Topic, string>()

/** uma frase do assunto, sem repetir a anterior */
export function phraseAbout(topic: Topic, version: MascotVersion) {
  const all = topic === 'anytime' ? [...PHRASES.anytime, ...OWN[version]] : PHRASES[topic]
  const fresh = all.filter((phrase) => phrase !== last.get(topic))
  const phrase = fresh[Math.floor(Math.random() * fresh.length)]
  last.set(topic, phrase)
  return phrase
}

export function greetingFor(hour: number): Topic {
  if (hour >= 5 && hour < 12) return 'morning'
  return hour >= 12 && hour < 18 ? 'afternoon' : 'evening'
}
