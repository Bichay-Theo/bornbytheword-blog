'use client';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { getDictionary } from '@/i18n/dictionaries';
import { Locale } from '@/i18n/config';
import ThemeToggle from './ThemeToggle';
import FontSizeToggler from './FontSizeToggler';

function SearchInput({ dict }: { dict: any }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [query, setQuery] = useState(searchParams.get('q') || '');

  // Keep internal state in sync if URL changes
  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    
    // Set query params
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set('q', value);
    } else {
      params.delete('q');
    }
    
    // Route appropriately
    if (pathname !== '/') {
      router.push(`/?${params.toString()}`);
    } else {
      router.replace(`/?${params.toString()}`);
    }
  };

  return (
    <input 
      type="text" 
      placeholder="بحث / Search..." 
      value={query}
      onChange={handleSearch}
      className="search-input"
    />
  );
}

const TRANSLATED_ARTICLES: Record<string, string[]> = {
  'penal-substitution-1-ot-redemption': ['ar', 'am', 'sw', 'mas', 'tmh', 'kab', 'shi', 'yo'],
  'penal-substitution-2-nt-lutron': ['ar', 'yo'],
};

function LanguageSwitcher({ currentLang }: { currentLang: string }) {
  const router = useRouter();
  const pathname = usePathname();

  const handleSwitch = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    // Strip current lang prefix if any
    let newPath = pathname;
    if (pathname.startsWith('/am')) newPath = pathname.replace(/^\/am/, '');
    else if (pathname.startsWith('/sw')) newPath = pathname.replace(/^\/sw/, '');
    else if (pathname.startsWith('/shi')) newPath = pathname.replace(/^\/shi/, '');
    else if (pathname.startsWith('/kab')) newPath = pathname.replace(/^\/kab/, '');
    else if (pathname.startsWith('/tmh')) newPath = pathname.replace(/^\/tmh/, '');
    else if (pathname.startsWith('/mas')) newPath = pathname.replace(/^\/mas/, '');
    else if (pathname.startsWith('/yo')) newPath = pathname.replace(/^\/yo/, '');
    
    if (newPath === '') newPath = '/';

    // If switching to a non-Arabic language from an article that isn't translated,
    // take the user to that language's home page instead of a 404
    if (newLang !== 'ar' && newPath !== '/') {
      const slug = newPath.replace(/^\//, '').split('/')[0];
      const supportedLangs = TRANSLATED_ARTICLES[slug];
      if (!supportedLangs || !supportedLangs.includes(newLang)) {
        newPath = '/';
      }
    }

    // Add new lang prefix if not ar
    if (newLang !== 'ar') {
      newPath = `/${newLang}${newPath === '/' ? '' : newPath}`;
    }
    
    router.push(newPath);
  };

  return (
    <select 
      value={currentLang} 
      onChange={handleSwitch}
      style={{
        padding: '0.4rem 0.8rem',
        borderRadius: '5px',
        border: '1px solid var(--secondary)',
        backgroundColor: 'var(--background)',
        color: 'var(--text-primary)',
        fontFamily: 'inherit',
        cursor: 'pointer',
        marginRight: '1rem',
        marginLeft: '1rem',
      }}
    >
      <option value="ar">🌐 العربية</option>
      <option value="am">🌐 አማርኛ</option>
      <option value="sw">🌐 Kiswahili</option>
      <option value="shi">🌐 Tashelhit</option>
      <option value="kab">🌐 Taqbaylit</option>
      <option value="tmh">🌐 Tamasheq</option>
      <option value="mas">🌐 Maa</option>
      <option value="yo">🌐 Èdè Yorùbá</option>
    </select>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  let lang: Locale = 'ar';
  if (pathname.startsWith('/am')) lang = 'am';
  if (pathname.startsWith('/sw')) lang = 'sw';
  if (pathname.startsWith('/shi')) lang = 'shi';
  if (pathname.startsWith('/kab')) lang = 'kab';
  if (pathname.startsWith('/tmh')) lang = 'tmh';
  if (pathname.startsWith('/mas')) lang = 'mas';
  if (pathname.startsWith('/yo')) lang = 'yo';
  
  const dict = getDictionary(lang);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <nav className="navbar" dir={dir}>
      <div className="navbar-container">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <Link href={lang === 'ar' ? '/' : `/${lang}`} className="navbar-logo">
            {dict.siteName}
          </Link>
          {lang === 'ar' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <a
                href="/bornbytheword-blog/atlas/"
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 'bold',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--secondary)',
                  color: 'var(--primary)',
                  textDecoration: 'none',
                }}
              >
                🗺️ أطلس العهد القديم
              </a>
              <a
                href="/bornbytheword-blog/timeline/"
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 'bold',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--secondary)',
                  color: 'var(--primary)',
                  textDecoration: 'none',
                }}
              >
                ⏳ الخط الزمني
              </a>
              <a
                href="https://www.youtube.com/@BornByTheWordAr"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.95rem',
                  fontWeight: 'bold',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--secondary)',
                  color: 'var(--primary)',
                  textDecoration: 'none',
                }}
                title="القناة المرئية الرسمية على يوتيوب"
              >
                <svg viewBox="0 0 24 24" width="17" height="17" fill="#CC0000" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                <span>قناة يوتيوب</span>
              </a>
            </div>
          )}
        </div>
        <div className="navbar-search" style={{ display: 'flex', alignItems: 'center' }}>
          <ThemeToggle />
          <FontSizeToggler />
          <LanguageSwitcher currentLang={lang} />
          <Suspense fallback={<input type="text" placeholder="..." className="search-input" disabled />}>
            <SearchInput dict={dict} />
          </Suspense>
        </div>
      </div>
    </nav>
  );
}
