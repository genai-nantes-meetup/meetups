/**
 * French dictionary: the source of truth for the key union (`Key`).
 * `en.ts` is typed against it, so a missing English key fails the type check.
 * `{count}` is replaced by `slideCount`.
 */
export const fr = {
  'site.title': 'GenAI Nantes',
  'site.tagline': 'Les meetups IA générative de Nantes : événements, présentations et ressources.',
  'site.description':
    'Retrouvez tous les événements du meetup GenAI Nantes et consultez les slides des présentations.',
  'banner.alt': 'GenAI Nantes : trois personnes qui discutent autour d’un verre',
  'nav.main': 'Navigation principale',
  'nav.events': 'Événements',
  'nav.skip': 'Aller au contenu',
  'nav.community': 'Communauté',
  'lang.switch': 'Changer de langue',
  'lang.switchTo': 'Passer le site en {language}',
  'home.nextEvents': 'Prochains événements',
  'home.empty': 'Aucun événement pour le moment.',
  'link.meetup': 'Meetup',
  'link.eventbrite': 'Eventbrite',
  'link.linkedin': 'LinkedIn',
  'link.newTab': '(s’ouvre dans un nouvel onglet)',
  'slides.one': '{count} slide',
  'slides.other': '{count} slides',
  'event.speakers': 'Intervenants',
  'event.back': 'Tous les événements',
  'event.links': "Liens de l'événement",
  'event.resources': 'Ressources',
  'event.slides': 'Présentations',
  'event.noSlides': "Les slides de cet événement ne sont pas encore disponibles.",
  'slide.kind.pdf': 'PDF',
  'slide.kind.html': 'HTML',
  'slide.kind.deck': 'Diaporama',
  'viewer.region': 'Visionneuse de présentation',
  'viewer.choose': 'Choisir une présentation',
  'viewer.open': 'Ouvrir la présentation',
  'viewer.loading': 'Chargement de la présentation…',
  'viewer.prev': 'Page précédente',
  'viewer.next': 'Page suivante',
  'viewer.download': 'Télécharger',
  'viewer.openInNewTab': 'Ouvrir dans un nouvel onglet',
  'viewer.error': 'Impossible d’afficher la présentation. Vous pouvez la télécharger.',
  'viewer.pageLabel': 'Page {page} sur {count}',
  'footer.source': 'Code source et présentations sur GitHub',
  'footer.community': 'Communauté GenAI Nantes',
  'community.title': 'Communauté',
  'community.description':
    'L’équipe qui organise le meetup GenAI Nantes et les entreprises partenaires qui le soutiennent.',
  'community.intro':
    'GenAI Nantes est organisé par des bénévoles passionnés d’IA générative, avec le soutien de ses partenaires.',
  'community.team': 'L’équipe',
  'community.partners': 'Partenaires',
  'community.thanks': 'Merci à nos partenaires !',
} as const;

export type Key = keyof typeof fr;
