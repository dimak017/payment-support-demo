import type { Locale } from '../types'

const ru = {
  badgeOfficial: 'Официально в РФ',
  badgeAccount: 'Счёт на ваше имя',
  badgeTracker: 'Трекер как посылка',
  badgeLangs: 'RU / FR / EN / MG',
  timeHint: 'Займёт 2 минуты · телефон или email',
  privacyShort: 'Ваши данные видите только вы и ваш куратор',
  howTitle: 'Как это работает — 4 простых шага',
  how1Title: 'Регистрация',
  how1Body: 'Телефон или email. Затем короткая анкета.',
  how2Title: 'Документы и доверенность',
  how2Body: 'Фото с телефона. Поможем с нотариусом или консульством.',
  how3Title: 'Отслеживание этапов',
  how3Body: 'Шкала с точками и уведомления от куратора.',
  how4Title: 'Выплаты на ваш личный счёт',
  how4Body: 'Деньги приходят на ваш личный счёт. Квитанции — в кабинете.',
  payTitle: 'Какие выплаты помогаем оформить',
  payNote: 'Федеральный ориентир; точные суммы и доли определяются по вашему делу',
  pay98: 'Указ № 98',
  pay306: 'Закон № 306-ФЗ',
  pay52: 'Страховая 52-ФЗ',
  needTitle: 'Что понадобится на старте',
  needHint: 'Пошаговый список откроется после регистрации',
  needPassport: 'Паспорт заявителя',
  needKinship: 'Документы о родстве',
  needDeath: 'Свидетельство о смерти / справки',
  needPoa: 'Нотариальная доверенность',
  sideSummary: 'Сводка по делу',
  sideContact: 'Написать куратору',
  sideLeft: 'Осталось',
  sideFinish: 'Прогноз финиша',
} as const

export type LandingKey = keyof typeof ru

const fr: Record<LandingKey, string> = {
  badgeOfficial: 'Officiel en Russie',
  badgeAccount: 'Compte à votre nom',
  badgeTracker: 'Suivi comme un colis',
  badgeLangs: 'RU / FR / EN / MG',
  timeHint: 'Environ 2 minutes · téléphone ou e-mail',
  privacyShort: 'Vos données ne sont visibles que par vous et votre conseiller',
  howTitle: 'Comment ça marche — 4 étapes simples',
  how1Title: 'Inscription',
  how1Body: 'Téléphone ou e-mail. Puis un court questionnaire.',
  how2Title: 'Documents et procuration',
  how2Body: 'Photo depuis le téléphone. Aide pour le notaire ou le consulat.',
  how3Title: 'Suivi des étapes',
  how3Body: 'Une échelle avec des points et des notifications du conseiller.',
  how4Title: 'Versements sur votre compte personnel',
  how4Body: 'L’argent arrive sur votre compte personnel. Les reçus sont dans l’espace.',
  payTitle: 'Quels versements nous aidons à constituer',
  payNote: 'Repère fédéral ; les montants et parts exacts dépendent de votre dossier',
  pay98: 'Décret n° 98',
  pay306: 'Loi n° 306-FZ',
  pay52: 'Assurance 52-FZ',
  needTitle: 'Ce qu’il faut au départ',
  needHint: 'La liste pas à pas s’ouvre après l’inscription',
  needPassport: 'Passeport du demandeur',
  needKinship: 'Justificatifs de parenté',
  needDeath: 'Acte de décès / attestations',
  needPoa: 'Procuration notariale',
  sideSummary: 'Résumé du dossier',
  sideContact: 'Écrire au conseiller',
  sideLeft: 'Reste',
  sideFinish: 'Fin prévue',
}

const en: Record<LandingKey, string> = {
  badgeOfficial: 'Official in Russia',
  badgeAccount: 'Account in your name',
  badgeTracker: 'Tracker like a parcel',
  badgeLangs: 'RU / FR / EN / MG',
  timeHint: 'About 2 minutes · phone or email',
  privacyShort: 'Only you and your case officer can see your data',
  howTitle: 'How it works — 4 simple steps',
  how1Title: 'Registration',
  how1Body: 'Phone or email. Then a short form.',
  how2Title: 'Documents and power of attorney',
  how2Body: 'A photo from the phone. Help with a notary or consulate.',
  how3Title: 'Step tracking',
  how3Body: 'A dotted progress line and notices from the officer.',
  how4Title: 'Payments to your personal account',
  how4Body: 'Money arrives on your personal account. Receipts stay in the cabinet.',
  payTitle: 'Which payments we help prepare',
  payNote: 'Federal reference amount; exact sums and shares depend on your case',
  pay98: 'Decree No. 98',
  pay306: 'Law No. 306-FZ',
  pay52: 'Insurance 52-FZ',
  needTitle: 'What you need at the start',
  needHint: 'The step-by-step list opens after registration',
  needPassport: 'Applicant passport',
  needKinship: 'Proof of kinship',
  needDeath: 'Death certificate / notices',
  needPoa: 'Notarised power of attorney',
  sideSummary: 'Case summary',
  sideContact: 'Write to the officer',
  sideLeft: 'Left',
  sideFinish: 'Estimated finish',
}

const mg: Record<LandingKey, string> = {
  badgeOfficial: 'Ofisialy any Rosia',
  badgeAccount: 'Kaonty amin’ny anaranao',
  badgeTracker: 'Fanaraha-maso toy ny fonosana',
  badgeLangs: 'RU / FR / EN / MG',
  timeHint: 'Tokony 2 minitra · telefaonina na email',
  privacyShort: 'Ianao sy ny mpanolotsainao ihany no mahita ny angonanao',
  howTitle: 'Ahoana no fandehany — dingana 4 tsotra',
  how1Title: 'Fisoratana anarana',
  how1Body: 'Telefaonina na email. Avy eo taratasy fohy.',
  how2Title: 'Taratasy sy fanomezam-pahefana',
  how2Body: 'Sary avy amin’ny finday. Fanampiana amin’ny notera na konsolata.',
  how3Title: 'Fanaraha-maso ny dingana',
  how3Body: 'Tsipika misy teboka sy fampahafantarana avy amin’ny mpanolotsaina.',
  how4Title: 'Vola amin’ny kaontinao manokana',
  how4Body: 'Tonga ao amin’ny kaontinao manokana ny vola. Ao amin’ny efitra ny rosia.',
  payTitle: 'Iza no fandoavam-bola ampianay alamina',
  payNote: 'Tombana federaly; ny tena vola sy ny anjara dia arakaraka ny raharahanao',
  pay98: 'Didy laharana faha-98',
  pay306: 'Lalàna 306-FZ',
  pay52: 'Fiantohana 52-FZ',
  needTitle: 'Inona no ilaina amin’ny fanombohana',
  needHint: 'Hisokatra aorian’ny fisoratana anarana ny lisitra isaky ny dingana',
  needPassport: 'Pasipaoron’ny mpangataka',
  needKinship: 'Taratasy momba ny havana',
  needDeath: 'Taratasy fahafatesana / fanamarinana',
  needPoa: 'Taratasy fanomezam-pahefana',
  sideSummary: 'Famintinana ny raharaha',
  sideContact: 'Manorata amin’ny mpanolotsaina',
  sideLeft: 'Sisa',
  sideFinish: 'Farany vinavinaina',
}

export const landingUi: Record<Locale, Record<LandingKey, string>> = { ru, fr, en, mg }

export function tl(locale: Locale, key: LandingKey): string {
  return landingUi[locale][key] ?? landingUi.ru[key]
}

export function missingLandingKeys(): string[] {
  const keys = Object.keys(ru) as LandingKey[]
  const missing: string[] = []
  for (const locale of ['fr', 'en', 'mg'] as Locale[]) {
    for (const key of keys) {
      if (!landingUi[locale][key]) missing.push(`${locale}:${key}`)
    }
  }
  return missing
}
