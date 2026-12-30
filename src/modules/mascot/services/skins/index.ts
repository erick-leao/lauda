import type { MascotVersion } from '@/types/mascot.types'
import type { Skin } from '../../types/mascot.types'
import { creature } from './creature'
import { sheet } from './sheet'

export const SKINS: Record<MascotVersion, Skin> = { sheet, creature }
