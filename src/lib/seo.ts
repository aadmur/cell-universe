import { seoFor, site } from '../content/site';

/** 程序化导出的剖面海报（运行时生成），用作 OG 图片。 */
let ogImageCache: string | null = null;

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** 每章独立的 title / description / OG / Twitter Card 与 JSON-LD。 */
export function applySeo(pathname: string, ogImage?: string): void {
  const meta = seoFor(pathname);
  document.title = meta.title;
  setMeta('name', 'description', meta.description);
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', meta.description);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:site_name', site.title);
  const canonical = new URL(pathname, window.location.origin).href;
  setMeta('property', 'og:url', canonical);
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = canonical;
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', meta.title);
  setMeta('name', 'twitter:description', meta.description);
  const image = ogImage ?? ogImageCache ?? new URL('/og-cell.png',location.origin).href;
  if (image) {
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:image', image);
  }

  let ld = document.head.querySelector<HTMLScriptElement>('script#ld-json');
  if (!ld) {
    ld = document.createElement('script');
    ld.id = 'ld-json';
    ld.type = 'application/ld+json';
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: meta.title,
    description: meta.description,
    educationalLevel: '高中生物学',
    learningResourceType: '交互式三维教学',
    inLanguage: 'zh-CN',
    isAccessibleForFree: true,
    provider: { '@type': 'Organization', name: site.brand },
  });
}

export function setOgImage(dataUrl: string): void {
  ogImageCache = dataUrl;
  setMeta('property', 'og:image', dataUrl);
  setMeta('name', 'twitter:image', dataUrl);
}
