import React from 'react';
import Link from 'next/link';
import { getDictionary } from '@/i18n/dictionaries';
import { Locale } from '@/i18n/config';

const TRANSLATED_ARTICLES: Record<string, string[]> = {
  'penal-substitution-1-ot-redemption': ['ar', 'am', 'sw', 'mas', 'tmh', 'kab', 'shi', 'yo'],
  'penal-substitution-2-nt-lutron': ['ar', 'yo'],
};

const LANG_LABELS: Record<string, string> = {
  ar: 'العربية',
  am: 'አማርኛ',
  sw: 'Kiswahili',
  mas: 'Maa',
  tmh: 'Tamasheq',
  kab: 'Taqbaylit',
  shi: 'Tashelhit',
  yo: 'Èdè Yorùbá',
};

function processHtmlAndExtractTOC(html: string, dict: any) {
  const toc: { id: string, text: string, level: number }[] = [];
  
  let idCounter = 0;
  let processedHtml = html.replace(/<(h[23])([^>]*)>(.*?)<\/\1>/gi, (match, tag, attrs, content) => {
    idCounter++;
    const id = `heading-${idCounter}`;
    const text = content.replace(/<[^>]+>/g, '').trim();
    if (text) {
      toc.push({ id, text, level: tag.toLowerCase() === 'h2' ? 2 : 3 });
    }
    const cleanContent = content.replace(/↩/g, '').trim();
    return `<${tag} id="${id}"${attrs}>${cleanContent} <a href="#toc" class="back-to-toc" title="↩">↩</a></${tag}>`;
  });

  // Fix image paths for GitHub Pages subpath (avoid double-prefixing /bornbytheword-blog)
  processedHtml = processedHtml.replace(/<img\s+([^>]*?)src="(\/(?!\/|bornbytheword-blog(?:\/|$))[^"]+)"/gi, '<img $1src="/bornbytheword-blog$2"');
  
  // Fix internal links for GitHub Pages subpath (avoid double-prefixing /bornbytheword-blog)
  processedHtml = processedHtml.replace(/href="(\/(?!\/|bornbytheword-blog(?:\/|$))[^"]+)"/gi, 'href="/bornbytheword-blog$1"');

  // Normalize bare relative post slug links (no scheme, no leading /, no #) to /bornbytheword-blog/<slug>
  processedHtml = processedHtml.replace(/href="([a-zA-Z0-9][a-zA-Z0-9_-]*(?:[?#][^"]*)?)"/gi, 'href="/bornbytheword-blog/$1"');

  const firstH2Match = processedHtml.match(/<h2[^>]*id="heading-/i);
  let htmlBeforeFirstH2 = processedHtml;
  let htmlAfterFirstH2 = '';
  
  if (firstH2Match && firstH2Match.index !== undefined) {
    htmlBeforeFirstH2 = processedHtml.substring(0, firstH2Match.index);
    htmlAfterFirstH2 = processedHtml.substring(firstH2Match.index);
  }

  return { processedHtml, htmlBeforeFirstH2, htmlAfterFirstH2, toc };
}

interface MarkdownLayoutProps {
  title?: string;
  date?: string;
  content: string;
  tocTitle?: string;
  showToc?: boolean;
  lang?: string;
  slug?: string;
  youtubeId?: string;
  youtubePlaylistId?: string;
}

import ImageZoom from './ImageZoom';
import BackToTop from './BackToTop';
import SocialShare from './SocialShare';
import RelatedPosts from './RelatedPosts';
import NewsletterForm from './NewsletterForm';
import YouTubeEpisodeCard from './YouTubeEpisodeCard';

interface RelatedPost {
  slug: string;
  title: string;
  published?: string;
}

export default function MarkdownLayout({ title, date, content, tocTitle, showToc = true, relatedPosts, lang = 'ar', slug, youtubeId, youtubePlaylistId }: MarkdownLayoutProps & { relatedPosts?: RelatedPost[] }) {
  const dict = getDictionary(lang as Locale);
  const finalTocTitle = tocTitle || dict.toc;
  const { processedHtml, htmlBeforeFirstH2, htmlAfterFirstH2, toc } = processHtmlAndExtractTOC(content, dict);

  const prefix = lang === 'ar' ? '' : `/${lang}`;

  return (
    <div style={{ display: 'flex', gap: '3rem', alignItems: 'flex-start' }}>
      <ImageZoom />
      <main style={{ flex: 1, minWidth: 0 }}>
        <nav style={{ marginBottom: '2rem' }}>
          <Link href={prefix === '' ? '/' : prefix} style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
            {lang === 'ar' ? '→ العودة للرئيسية' : `← ${dict.home}`}
          </Link>
        </nav>
        
        <article className="blog-post-content">
          {title && (
            <header style={{ marginBottom: '3rem', borderBottom: '2px solid var(--secondary)', paddingBottom: '2rem' }}>
              <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                {title}
              </h1>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                {date && (
                  <time style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
                    {date}
                  </time>
                )}
                {slug && TRANSLATED_ARTICLES[slug] && (
                  <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.9rem', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Read in:</span>
                    {TRANSLATED_ARTICLES[slug].filter(l => l !== lang).map(l => (
                      <Link 
                        key={l} 
                        href={l === 'ar' ? `/${slug}` : `/${l}/${slug}`} 
                        style={{ color: 'var(--primary)', textDecoration: 'none' }}
                      >
                        {LANG_LABELS[l] || l}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </header>
          )}

          {youtubeId && (
            <YouTubeEpisodeCard
              youtubeId={youtubeId}
              playlistId={youtubePlaylistId}
              title={title}
            />
          )}

          {htmlBeforeFirstH2 && (
            <div 
              className="post-html"
              dangerouslySetInnerHTML={{ __html: htmlBeforeFirstH2 }} 
            />
          )}

          {showToc && toc.length > 0 && (
            <aside id="toc" style={{ width: 'fit-content', minWidth: '250px', maxWidth: '100%', marginBottom: '2.5rem', background: 'var(--card-bg)', padding: '1.2rem', borderRadius: '8px', border: '1px solid var(--secondary)' }} className="toc-inline">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', color: 'var(--primary)', borderBottom: '1px solid var(--secondary)', paddingBottom: '0.5rem' }}>
                {finalTocTitle}
              </h3>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {toc.map(item => {
                  const isChapter = item.level === 2 && item.text.replace(/[\u0617-\u061A\u064B-\u0652]/g, '').includes('فصل');
                  return (
                    <li key={item.id} style={{ marginBottom: '0.4rem', paddingRight: item.level === 3 && lang === 'ar' ? '1rem' : '0', paddingLeft: item.level === 3 && lang !== 'ar' ? '1rem' : '0' }}>
                      <a 
                        href={`#${item.id}`} 
                        className="toc-link" 
                        style={{ 
                          color: isChapter ? 'var(--primary)' : 'inherit', 
                          fontWeight: isChapter ? 'bold' : 'normal',
                          display: 'block',
                          fontSize: item.level === 3 ? '0.9rem' : '0.95rem'
                        }}
                      >
                        {item.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}

          {htmlAfterFirstH2 && (
            <div 
              className="post-html"
              dangerouslySetInnerHTML={{ __html: htmlAfterFirstH2 }} 
            />
          )}
          
          <div style={{ clear: 'both' }}></div>

          <div style={{ margin: '4rem 0 2rem 0' }}>
            <SocialShare title={title} shareText={(dict as any).shareArticle || 'شارك هذا المقال:'} />
          </div>

          <div style={{ margin: '3rem 0' }}>
            <NewsletterForm 
              title={(dict as any).newsletterTitle}
              desc={(dict as any).newsletterDesc}
              placeholder={(dict as any).newsletterPlaceholder}
              submitBtn={(dict as any).newsletterSubmit}
              loadingBtn={(dict as any).newsletterLoading}
              successMsg={(dict as any).newsletterSuccess}
              errorMsg={(dict as any).newsletterError}
            />
          </div>

          {relatedPosts && relatedPosts.length > 0 && (
            <div style={{ margin: '3rem 0' }}>
              <RelatedPosts posts={relatedPosts} />
            </div>
          )}

          <div style={{ textAlign: 'center', margin: '3rem 0', fontWeight: 'bold', display: 'flex', justifyContent: 'center', gap: '2rem' }}>
            <Link href={prefix === '' ? '/' : prefix} style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: '1.1rem' }}>
              {dict.home} 🏠
            </Link>
            <BackToTop text={(dict as any).backToTop} />
          </div>
        </article>
      </main>
    </div>
  );
}
