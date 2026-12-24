import type { Locale } from '../types'

export interface BrandCopy {
  name: string
  nameShort: string
  subtitle: string
  point1: string
  point2: string
  point3: string
  trust: string
  requisites: string
  contacts: string
  innLabel: string
}

export const brandCopy: Record<Locale, BrandCopy> = {
  ru: {
    name: 'ЦЕНТР СОДЕЙСТВИЯ В ПОЛУЧЕНИИ ВЫПЛАТ',
    nameShort: 'Центр выплат',
    subtitle: 'Помощь иностранным семьям в получении выплат в РФ',
    point1: 'Разбор вашей ситуации и документов',
    point2: 'Помощь в подготовке заявлений и обращений',
    point3: 'Сопровождение при взаимодействии с ведомствами',
    trust: 'Индивидуальный подход • Конфиденциальность • Понятный порядок действий',
    requisites: 'Реквизиты компании (задаются в настройках)',
    contacts: 'Телефон / Telegram / WhatsApp (демо)',
    innLabel: 'ИНН',
  },
  fr: {
    name: 'CENTRE D’ASSISTANCE POUR L’OBTENTION DES VERSEMENTS',
    nameShort: 'Centre des versements',
    subtitle: 'Aide aux familles étrangères pour obtenir les versements en Russie',
    point1: 'Analyse de votre situation et de vos documents',
    point2: 'Aide à la préparation des demandes et des recours',
    point3: 'Accompagnement dans les échanges avec les administrations',
    trust: 'Approche individuelle • Confidentialité • Démarches claires',
    requisites: 'Coordonnées de la société (à renseigner dans les paramètres)',
    contacts: 'Téléphone / Telegram / WhatsApp (démo)',
    innLabel: 'INN',
  },
  en: {
    name: 'CENTER FOR ASSISTANCE IN OBTAINING PAYMENTS',
    nameShort: 'Payments center',
    subtitle: 'Help for foreign families obtaining payments in Russia',
    point1: 'Review of your situation and documents',
    point2: 'Help preparing applications and requests',
    point3: 'Support when dealing with the authorities',
    trust: 'Individual approach • Confidentiality • A clear sequence of steps',
    requisites: 'Company details (set in settings)',
    contacts: 'Phone / Telegram / WhatsApp (demo)',
    innLabel: 'INN',
  },
  mg: {
    name: 'FOIBE FANAMPIANA AMIN’NY FAHAZOANA VOLA',
    nameShort: 'Foibe vola',
    subtitle: 'Fanampiana ny fianakaviana vahiny hahazo vola any Rosia',
    point1: 'Fijerena ny toe-javatra sy ny taratasinareo',
    point2: 'Fanampiana amin’ny fanomanana fangatahana sy taratasy',
    point3: 'Fanohanana rehefa mifandray amin’ny sampan-draharaha',
    trust: 'Fomba manokana • Tsiambaratelo • Dingana mazava',
    requisites: 'Mombamomba ny orinasa (apetraka ao amin’ny fikirakirana)',
    contacts: 'Telefaonina / Telegram / WhatsApp (demo)',
    innLabel: 'INN',
  },
}
