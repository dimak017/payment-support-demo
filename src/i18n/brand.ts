import type { Locale } from '../types'

export interface BrandCopy {
  name: string
  nameShort: string
  headerTagline: string
  subtitle: string
  point1: string
  point2: string
  point3: string
  trust: string
  privateNote: string
  requisites: string
  contacts: string
  innLabel: string
}

export const brandCopy: Record<Locale, BrandCopy> = {
  ru: {
    name: 'ЦЕНТР СОДЕЙСТВИЯ В ПОЛУЧЕНИИ ВЫПЛАТ',
    nameShort: 'Центр выплат',
    headerTagline: 'Сопровождение иностранных семей в РФ',
    subtitle: 'Помощь иностранным семьям в получении выплат в РФ',
    point1: 'Разбор вашей ситуации и документов',
    point2: 'Помощь в подготовке заявлений и обращений',
    point3: 'Сопровождение при взаимодействии с ведомствами',
    trust: 'Внимание к каждой ситуации • Конфиденциальность • Понятный порядок действий',
    privateNote: 'Частный сервис сопровождения — не является госорганом',
    requisites: 'Реквизиты компании (задаются в настройках)',
    contacts: 'Телефон / Telegram / WhatsApp (демо)',
    innLabel: 'ИНН',
  },
  fr: {
    name: 'CENTRE D’ASSISTANCE POUR L’OBTENTION DES VERSEMENTS',
    nameShort: 'Centre des versements',
    headerTagline: 'Accompagnement des familles étrangères en Russie',
    subtitle: 'Aide aux familles étrangères pour obtenir les versements en Russie',
    point1: 'Analyse de votre situation et de vos documents',
    point2: 'Aide à la préparation des demandes et des recours',
    point3: 'Accompagnement dans les échanges avec les administrations',
    trust: 'Attention à chaque situation • Confidentialité • Démarches claires',
    privateNote: 'Service privé d’accompagnement — n’est pas un organisme d’État',
    requisites: 'Coordonnées de la société (à renseigner dans les paramètres)',
    contacts: 'Téléphone / Telegram / WhatsApp (démo)',
    innLabel: 'INN',
  },
  en: {
    name: 'CENTER FOR ASSISTANCE IN OBTAINING PAYMENTS',
    nameShort: 'Payments center',
    headerTagline: 'Support for foreign families in Russia',
    subtitle: 'Help for foreign families obtaining payments in Russia',
    point1: 'Review of your situation and documents',
    point2: 'Help preparing applications and requests',
    point3: 'Support when dealing with the authorities',
    trust: 'Attention to every situation • Confidentiality • A clear sequence of steps',
    privateNote: 'A private support service — not a government body',
    requisites: 'Company details (set in settings)',
    contacts: 'Phone / Telegram / WhatsApp (demo)',
    innLabel: 'INN',
  },
  mg: {
    name: 'FOIBE FANAMPIANA AMIN’NY FAHAZOANA VOLA',
    nameShort: 'Foibe vola',
    headerTagline: 'Fanohanana ny fianakaviana vahiny any Rosia',
    subtitle: 'Fanampiana ny fianakaviana vahiny hahazo vola any Rosia',
    point1: 'Fijerena ny toe-javatra sy ny taratasinareo',
    point2: 'Fanampiana amin’ny fanomanana fangatahana sy taratasy',
    point3: 'Fanohanana rehefa mifandray amin’ny sampan-draharaha',
    trust: 'Fijerena ny toe-javatra tsirairay • Tsiambaratelo • Dingana mazava',
    privateNote: 'Serivisy manokana fanohanana — tsy sampan-draharaham-panjakana',
    requisites: 'Mombamomba ny orinasa (apetraka ao amin’ny fikirakirana)',
    contacts: 'Telefaonina / Telegram / WhatsApp (demo)',
    innLabel: 'INN',
  },
}
