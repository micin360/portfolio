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
  'site.title': 'Martin Luskač — portfolio',
  'site.description':
    'Martin Luskač – designér & marketingový specialista. 2D a 3D grafika, video postprodukce a motion design.',
  'nav.label': 'Hlavní navigace',
  'nav.home': 'Úvod',
  'nav.projects': 'Projekty',
  'nav.about': 'O mně',
  'nav.contact': 'Kontakt',
  'nav.skip': 'Přeskočit na obsah',
  'nav.menu': 'Menu',
  'lang.switch': 'Switch to English',
  'lang.label': 'Jazyk – angličtina (English)',
  'theme.light': 'Světlý motiv',

  'home.kicker': 'Martin Luskač',
  'home.tagline': 'Designér & marketingový specialista',
  'home.intro':
    'Multidisciplinární kreativec s rozsáhlými zkušenostmi ve 2D a 3D grafice, video postprodukci a motion designu.',
  'home.cta.projects': 'Prohlédnout projekty',
  'home.cta.about': 'Více o mně',
  'home.featured': 'Vybrané projekty',
  'home.allProjects': 'Všechny projekty',
  'home.sceneLabel': 'Dekorativní 3D scéna: pomalu rotující drátěný objekt',

  'projects.title': 'Projekty',
  'projects.intro':
    'Projekty v Unreal Engine a Blenderu a vlastní nástroje. Filtrujte podle nástroje a disciplíny.',
  'projects.filter.label': 'Filtrovat podle nástroje',
  'projects.filter.disciplineLabel': 'Filtrovat podle disciplíny',
  'projects.filter.tool': 'Nástroj',
  'projects.filter.discipline': 'Disciplína',
  'projects.filter.all': 'Vše',
  'projects.empty': 'V této kategorii zatím nic není.',
  'projects.count': 'Zobrazeno projektů:',

  'type.unreal': 'Unreal Engine',
  'type.blender': 'Blender',
  'type.tools': 'Nástroje',

  'discipline.procedural': 'Procedurální',
  'discipline.simulation': 'Simulace',
  'discipline.shading': 'Shading a materiály',
  'discipline.characters': 'Postavy',
  'discipline.environments': 'Prostředí',
  'discipline.product': 'Produktová vizualizace',
  'discipline.modelling': 'Modelování',
  'discipline.sculpting': 'Sculpting',

  'project.back': 'Zpět na projekty',
  'project.model': '3D model',
  'project.modelHint': 'Táhněte pro otočení, kolečkem nebo dvěma prsty přiblížíte.',
  'project.modelLoad': 'Načíst 3D model',
  'project.modelLabel': 'Interaktivní 3D model projektu',
  'project.gallery': 'Galerie',
  'project.video': 'Video',
  'project.videoTitle': 'Video k projektu',
  'project.videos': 'Videa',
  'project.about': 'O projektu',
  'project.tools': 'Použité nástroje',
  'project.links': 'Odkazy',
  'project.date': 'Datum',
  'project.type': 'Typ',
  'project.disciplines': 'Disciplína',
  'project.tags': 'Štítky',
  'project.missingTranslation': 'Tento projekt zatím nemá anglickou verzi.',

  'about.title': 'O mně',
  'about.skills': 'Dovednosti a software',
  'about.experience': 'Pracovní zkušenosti',
  'about.education': 'Vzdělání a osvědčení',
  'about.languages': 'Jazyky',
  'about.interests': 'Zájmy',
  'about.photoAlt': 'Fotografie',

  'contact.title': 'Kontakt',
  'contact.intro': 'Napište mi e-mail, nebo mě najdete na GitHubu a sociálních sítích.',
  'contact.email': 'E-mail',
  'contact.emailPlaceholder': '[e-mail doplním později]',
  'contact.github': 'GitHub',
  'contact.social': 'Sítě',
  'contact.newTab': '(otevře se v nové kartě)',

  'footer.made': 'Postaveno s Astro, three.js a model-viewer.',
  'footer.source': 'Zdrojový kód',

  'notFound.title': 'Stránka nenalezena',
  'notFound.text': 'Tahle stránka neexistuje nebo byla přesunuta.',
  'notFound.home': 'Zpět na úvod',

  'date.locale': 'cs-CZ',
} as const;

export type UiKey = keyof typeof cs;

const en: Record<UiKey, string> = {
  'site.title': 'Martin Luskač — portfolio',
  'site.description':
    'Martin Luskač – designer & marketing specialist. 2D and 3D graphics, video post-production and motion design.',
  'nav.label': 'Main navigation',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.about': 'About',
  'nav.contact': 'Contact',
  'nav.skip': 'Skip to content',
  'nav.menu': 'Menu',
  'lang.switch': 'Přepnout do češtiny',
  'lang.label': 'Language – English',
  'theme.light': 'Light theme',

  'home.kicker': 'Martin Luskač',
  'home.tagline': 'Designer & Marketing Specialist',
  'home.intro':
    'A multidisciplinary creative with extensive experience in 2D and 3D graphics, video post-production and motion design.',
  'home.cta.projects': 'Browse projects',
  'home.cta.about': 'More about me',
  'home.featured': 'Featured projects',
  'home.allProjects': 'All projects',
  'home.sceneLabel': 'Decorative 3D scene: a slowly rotating wireframe object',

  'projects.title': 'Projects',
  'projects.intro':
    'Projects in Unreal Engine and Blender, plus my own tools. Filter by tool and discipline.',
  'projects.filter.label': 'Filter by tool',
  'projects.filter.disciplineLabel': 'Filter by discipline',
  'projects.filter.tool': 'Tool',
  'projects.filter.discipline': 'Discipline',
  'projects.filter.all': 'All',
  'projects.empty': 'Nothing in this category yet.',
  'projects.count': 'Projects shown:',

  'type.unreal': 'Unreal Engine',
  'type.blender': 'Blender',
  'type.tools': 'Tools',

  'discipline.procedural': 'Procedural',
  'discipline.simulation': 'Simulation',
  'discipline.shading': 'Shading & materials',
  'discipline.characters': 'Characters',
  'discipline.environments': 'Environments',
  'discipline.product': 'Product visualization',
  'discipline.modelling': 'Modelling',
  'discipline.sculpting': 'Sculpting',

  'project.back': 'Back to projects',
  'project.model': '3D model',
  'project.modelHint': 'Drag to rotate, scroll or pinch to zoom.',
  'project.modelLoad': 'Load 3D model',
  'project.modelLabel': 'Interactive 3D model of the project',
  'project.gallery': 'Gallery',
  'project.video': 'Video',
  'project.videoTitle': 'Project video',
  'project.videos': 'Videos',
  'project.about': 'About the project',
  'project.tools': 'Tools used',
  'project.links': 'Links',
  'project.date': 'Date',
  'project.type': 'Type',
  'project.disciplines': 'Discipline',
  'project.tags': 'Tags',
  'project.missingTranslation': 'This project does not have a Czech version yet.',

  'about.title': 'About me',
  'about.skills': 'Skills and software',
  'about.experience': 'Work experience',
  'about.education': 'Education and certification',
  'about.languages': 'Languages',
  'about.interests': 'Interests',
  'about.photoAlt': 'Photo',

  'contact.title': 'Contact',
  'contact.intro': 'Send me an e-mail or find me on GitHub and social media.',
  'contact.email': 'E-mail',
  'contact.emailPlaceholder': '[e-mail coming soon]',
  'contact.github': 'GitHub',
  'contact.social': 'Elsewhere',
  'contact.newTab': '(opens in a new tab)',

  'footer.made': 'Built with Astro, three.js and model-viewer.',
  'footer.source': 'Source code',

  'notFound.title': 'Page not found',
  'notFound.text': 'This page does not exist or has moved.',
  'notFound.home': 'Back home',

  'date.locale': 'en-GB',
};

export const ui: Record<Lang, Record<UiKey, string>> = { cs, en };

/** Typy projektů – klíče musí odpovídat `type.*` ve slovníku a schématu obsahu. */
export const projectTypes = ['unreal', 'blender', 'tools'] as const;
export type ProjectType = (typeof projectTypes)[number];

/**
 * Disciplíny (druhá úroveň štítků vedle nástroje) – klíče musí odpovídat
 * `discipline.*` ve slovníku, schématu obsahu a výběru v `.pages.yml`.
 */
export const projectDisciplines = [
  'procedural',
  'simulation',
  'shading',
  'characters',
  'environments',
  'product',
  'modelling',
  'sculpting',
] as const;
export type ProjectDiscipline = (typeof projectDisciplines)[number];
