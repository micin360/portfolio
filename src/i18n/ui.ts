/**
 * Slovník textů rozhraní. Každý klíč musí existovat v obou jazycích
 * (TypeScript to hlídá přes typ `UiKey`).
 */
export const languages = {
  cs: 'Čeština',
  en: 'English',
} as const;

export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'cs';

const cs = {
  'site.title': 'micin360 — portfolio',
  'site.description': 'Osobní portfolio: 3D, nástroje, hry a hudba.',
  'nav.label': 'Hlavní navigace',
  'nav.home': 'Úvod',
  'nav.projects': 'Projekty',
  'nav.about': 'O mně',
  'nav.contact': 'Kontakt',
  'nav.skip': 'Přeskočit na obsah',
  'nav.menu': 'Menu',
  'lang.switch': 'Switch to English',
  'lang.switchShort': 'EN',

  'home.kicker': 'Ahoj, tady micin360',
  'home.tagline':
    'Zástupná věta o mně — dělám 3D, píšu nástroje a občas hru nebo hudbu.',
  'home.cta.projects': 'Prohlédnout projekty',
  'home.cta.about': 'Více o mně',
  'home.featured': 'Vybrané projekty',
  'home.allProjects': 'Všechny projekty',
  'home.sceneLabel': 'Dekorativní 3D scéna: pomalu rotující drátěný objekt',

  'projects.title': 'Projekty',
  'projects.intro': 'Výběr z toho, na čem pracuji. Filtrujte podle typu.',
  'projects.filter.label': 'Filtrovat podle typu',
  'projects.filter.all': 'Vše',
  'projects.empty': 'V této kategorii zatím nic není.',
  'projects.count': 'Zobrazeno projektů:',

  'type.3d': '3D',
  'type.tools': 'Nástroje',
  'type.games': 'Hry',
  'type.music': 'Hudba',

  'project.back': '← Zpět na projekty',
  'project.model': '3D model',
  'project.modelHint': 'Táhněte pro otočení, kolečkem nebo dvěma prsty přiblížíte.',
  'project.modelLoad': 'Načíst 3D model',
  'project.modelLabel': 'Interaktivní 3D model projektu',
  'project.gallery': 'Galerie',
  'project.video': 'Video',
  'project.videoTitle': 'Video k projektu',
  'project.about': 'O projektu',
  'project.tools': 'Použité nástroje',
  'project.links': 'Odkazy',
  'project.date': 'Datum',
  'project.type': 'Typ',
  'project.tags': 'Štítky',
  'project.missingTranslation': 'Tento projekt zatím nemá anglickou verzi.',

  'about.title': 'O mně',
  'about.skills': 'Dovednosti',
  'about.photoAlt': 'Fotografie',

  'contact.title': 'Kontakt',
  'contact.intro': 'Nejrychleji mě zastihnete e-mailem nebo na GitHubu.',
  'contact.email': 'E-mail',
  'contact.emailPlaceholder': '[e-mail doplním později]',
  'contact.github': 'GitHub',
  'contact.social': 'Sítě',

  'footer.made': 'Postaveno s Astro, three.js a model-viewer.',
  'footer.source': 'Zdrojový kód',

  'notFound.title': 'Stránka nenalezena',
  'notFound.text': 'Tahle stránka neexistuje nebo byla přesunuta.',
  'notFound.home': 'Zpět na úvod',

  'date.locale': 'cs-CZ',
} as const;

export type UiKey = keyof typeof cs;

const en: Record<UiKey, string> = {
  'site.title': 'micin360 — portfolio',
  'site.description': 'Personal portfolio: 3D, tools, games and music.',
  'nav.label': 'Main navigation',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.about': 'About',
  'nav.contact': 'Contact',
  'nav.skip': 'Skip to content',
  'nav.menu': 'Menu',
  'lang.switch': 'Přepnout do češtiny',
  'lang.switchShort': 'CZ',

  'home.kicker': 'Hi, micin360 here',
  'home.tagline':
    'Placeholder sentence about me — I make 3D, write tools and sometimes a game or music.',
  'home.cta.projects': 'Browse projects',
  'home.cta.about': 'More about me',
  'home.featured': 'Featured projects',
  'home.allProjects': 'All projects',
  'home.sceneLabel': 'Decorative 3D scene: a slowly rotating wireframe object',

  'projects.title': 'Projects',
  'projects.intro': 'A selection of what I work on. Filter by type.',
  'projects.filter.label': 'Filter by type',
  'projects.filter.all': 'All',
  'projects.empty': 'Nothing in this category yet.',
  'projects.count': 'Projects shown:',

  'type.3d': '3D',
  'type.tools': 'Tools',
  'type.games': 'Games',
  'type.music': 'Music',

  'project.back': '← Back to projects',
  'project.model': '3D model',
  'project.modelHint': 'Drag to rotate, scroll or pinch to zoom.',
  'project.modelLoad': 'Load 3D model',
  'project.modelLabel': 'Interactive 3D model of the project',
  'project.gallery': 'Gallery',
  'project.video': 'Video',
  'project.videoTitle': 'Project video',
  'project.about': 'About the project',
  'project.tools': 'Tools used',
  'project.links': 'Links',
  'project.date': 'Date',
  'project.type': 'Type',
  'project.tags': 'Tags',
  'project.missingTranslation': 'This project does not have a Czech version yet.',

  'about.title': 'About me',
  'about.skills': 'Skills',
  'about.photoAlt': 'Photo',

  'contact.title': 'Contact',
  'contact.intro': 'The quickest way to reach me is e-mail or GitHub.',
  'contact.email': 'E-mail',
  'contact.emailPlaceholder': '[e-mail coming soon]',
  'contact.github': 'GitHub',
  'contact.social': 'Elsewhere',

  'footer.made': 'Built with Astro, three.js and model-viewer.',
  'footer.source': 'Source code',

  'notFound.title': 'Page not found',
  'notFound.text': 'This page does not exist or has moved.',
  'notFound.home': 'Back home',

  'date.locale': 'en-GB',
};

export const ui: Record<Lang, Record<UiKey, string>> = { cs, en };

/** Typy projektů – klíče musí odpovídat `type.*` ve slovníku a schématu obsahu. */
export const projectTypes = ['3d', 'tools', 'games', 'music'] as const;
export type ProjectType = (typeof projectTypes)[number];
