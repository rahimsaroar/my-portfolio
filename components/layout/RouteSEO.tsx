import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Per-route SEO for the SPA: title, description, canonical, og:url/title,
 * twitter:url/title and robots. Without this every route keeps the home
 * page's canonical, so Google treats /gallery, /tools ... as duplicates of "/".
 */
const BASE_URL = 'https://rahimsaroar.is-a.dev';
const SUFFIX = ' | Rahim Saroar Mishu';

type PageSEO = { title?: string; description?: string; noindex?: boolean };

const PAGES: Record<string, PageSEO> = {
  '/': {}, // home → keep whatever index.html defines
  '/gallery': {
    title: 'Photo Gallery' + SUFFIX,
    description: 'Photo gallery of Rahim Saroar Mishu - portraits, events, travel and developer life in Bangladesh.',
  },
  '/tools': {
    title: 'Online Tools & Playground' + SUFFIX,
    description: 'Free online tools by Rahim Saroar Mishu - calculator, GPA calculator, weather, focus timer, speed test and more.',
  },
  '/assistant': {
    title: 'Bolto AI Assistant' + SUFFIX,
    description: 'Talk to Bolto, the AI voice assistant built by Rahim Saroar Mishu.',
  },
  '/trades': {
    title: 'Verified Trade Record' + SUFFIX,
    description: 'Transparent trading performance record of Rahim Saroar Mishu - win rate, cumulative RR chart and full trade log.',
  },
  '/support': {
    title: 'Support' + SUFFIX,
    description: 'Support and contact page for the portfolio of Rahim Saroar Mishu.',
  },
  '/privacy': {
    title: 'Privacy Policy' + SUFFIX,
    description: 'Privacy policy of the portfolio website of Rahim Saroar Mishu.',
  },
  '/terms': {
    title: 'Terms and Conditions' + SUFFIX,
    description: 'Terms and conditions for using the portfolio website of Rahim Saroar Mishu.',
  },
  // private / utility pages → never index
  '/admin': { noindex: true },
  '/profile': { noindex: true },
  '/vault': { noindex: true },
  '/link': { noindex: true },
};

const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
};

const RouteSEO = () => {
  const { pathname } = useLocation();
  // remember what index.html shipped with so "/" can restore it
  const defaults = useRef<{ title: string; desc: string; robots: string } | null>(null);

  useEffect(() => {
    if (!defaults.current) {
      defaults.current = {
        title: document.title,
        desc: document.head.querySelector('meta[name="description"]')?.getAttribute('content') || '',
        robots:
          document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ||
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      };
    }
    const d = defaults.current;

    const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    const known = PAGES[clean];
    const page: PageSEO = known ?? { noindex: true }; // unknown URL → noindex
    const title = page.title || d.title;
    const desc = page.description || d.desc;
    const url = BASE_URL + (clean === '/' ? '/' : clean);

    document.title = title;
    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[name="robots"]', 'name', 'robots', page.noindex ? 'noindex, nofollow' : d.robots);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;

    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
    setMeta('meta[name="twitter:url"]', 'name', 'twitter:url', url);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', desc);
  }, [pathname]);

  return null;
};

export default RouteSEO;
