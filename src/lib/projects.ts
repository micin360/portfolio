import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

export type Project = CollectionEntry<'projects'>;

/** `cs/ezdraft` → `ezdraft` */
export function projectSlug(entry: Project): string {
  return entry.id.split('/').slice(1).join('/');
}

export function projectLang(entry: Project): Lang {
  return entry.id.split('/')[0] as Lang;
}

/** Publikované projekty daného jazyka: podle `order`, pak od nejnovějšího. */
export async function getProjects(lang: Lang): Promise<Project[]> {
  const all = await getCollection(
    'projects',
    (p) => projectLang(p) === lang && !p.data.draft,
  );
  const orderOf = (p: Project) => p.data.order ?? Number.POSITIVE_INFINITY;
  const timeOf = (p: Project) => p.data.date?.valueOf() ?? 0;
  return all.sort(
    (a, b) =>
      orderOf(a) - orderOf(b) || timeOf(b) - timeOf(a) || a.data.title.localeCompare(b.data.title),
  );
}

export async function getFeaturedProjects(lang: Lang, count = 3) {
  const all = await getProjects(lang);
  const featured = all.filter((p) => p.data.featured);
  // doplnit nejnovějšími, kdyby vybraných bylo málo
  const rest = all.filter((p) => !p.data.featured);
  return [...featured, ...rest].slice(0, count);
}

/** Je video na výšku? Ruční nastavení má přednost, jinak YouTube Shorts = na výšku. */
export function isVerticalVideo(url: string, vertical: boolean | null = null): boolean {
  if (vertical !== null) return vertical;
  try {
    return /(^|\.)youtube\.com$/.test(new URL(url).hostname) && new URL(url).pathname.startsWith('/shorts/');
  } catch {
    return false;
  }
}

/** Převede odkaz na YouTube/Vimeo na adresu pro <iframe>. Jinak `null`. */
export function toEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') {
      return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const id =
        u.searchParams.get('v') ??
        u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = u.pathname.match(/(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}?dnt=1` : null;
    }
  } catch {
    /* neplatná URL */
  }
  return null;
}
