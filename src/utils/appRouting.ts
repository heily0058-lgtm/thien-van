import { CELESTIAL_BODIES } from '../data/solarSystemData';
import type { AppView } from '../components/TopBar';

export const SHARED_APP_FALLBACK_URL =
  'https://ais-pre-x4xzb6fxx6xae53geyqwk3-247706723413.asia-east1.run.app';

const VALID_BODY_IDS = new Set(CELESTIAL_BODIES.map((b) => b.id));

const VIEW_TO_SLUG: Record<AppView, string> = {
  explore: 'he-mat-troi',
  astronaut: 'phi-hanh-gia',
  phenomena: 'hien-tuong',
  compare: 'so-sanh',
  game: 'tro-choi',
  portal: 'tu-dien',
};

const SLUG_TO_VIEW: Record<string, AppView> = {
  'he-mat-troi': 'explore',
  explore: 'explore',
  'phi-hanh-gia': 'astronaut',
  astronaut: 'astronaut',
  eva: 'astronaut',
  'hien-tuong': 'phenomena',
  phenomena: 'phenomena',
  'so-sanh': 'compare',
  compare: 'compare',
  'tro-choi': 'game',
  game: 'game',
  'tu-dien': 'portal',
  portal: 'portal',
};

export interface ParsedRoute {
  view: AppView;
  bodyId: string | null;
}

export function parseLocationRoute(): ParsedRoute {
  if (typeof window === 'undefined') {
    return { view: 'explore', bodyId: null };
  }

  // 1. Check hash route e.g. #/hanh-tinh/earth or #/hien-tuong
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (rawHash) {
    const parts = rawHash.split('/').filter(Boolean);
    if (parts[0] === 'hanh-tinh' || parts[0] === 'planet') {
      const candidate = parts[1];
      return {
        view: 'explore',
        bodyId: candidate && VALID_BODY_IDS.has(candidate) ? candidate : null,
      };
    }
    const matchedView = SLUG_TO_VIEW[parts[0]];
    if (matchedView) {
      const candidate = parts[1];
      return {
        view: matchedView,
        bodyId: candidate && VALID_BODY_IDS.has(candidate) ? candidate : null,
      };
    }
  }

  // 2. Fallback: support query params ?view=...&planet=...
  const params = new URLSearchParams(window.location.search);
  const qView = (params.get('view') || '').toLowerCase();
  const qPlanet = (params.get('planet') || '').toLowerCase();
  const resolvedView: AppView = SLUG_TO_VIEW[qView] || 'explore';
  const resolvedBody = VALID_BODY_IDS.has(qPlanet) ? qPlanet : null;

  return { view: resolvedView, bodyId: resolvedBody };
}

export function toHashRoute(view: AppView, bodyId?: string | null): string {
  if (view === 'explore' && bodyId && VALID_BODY_IDS.has(bodyId)) {
    return `#/hanh-tinh/${bodyId}`;
  }
  if ((view === 'compare' || view === 'astronaut') && bodyId && VALID_BODY_IDS.has(bodyId)) {
    return `#/${VIEW_TO_SLUG[view]}/${bodyId}`;
  }
  return `#/${VIEW_TO_SLUG[view]}`;
}

export function getAppBaseUrl(): string {
  if (typeof window === 'undefined') return SHARED_APP_FALLBACK_URL;
  const { origin, pathname } = window.location;
  // Clean trailing slash
  const cleanPath = pathname === '/' ? '' : pathname.replace(/\/+$/, '');
  return `${origin}${cleanPath}`;
}

export function buildShareUrl(view: AppView, bodyId?: string | null, customBase?: string): string {
  const base = (customBase || getAppBaseUrl()).replace(/\/+$/, '');
  return `${base}/${toHashRoute(view, bodyId)}`;
}

export function validateExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
