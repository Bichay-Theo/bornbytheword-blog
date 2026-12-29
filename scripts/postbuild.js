const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'out');
const postsDir = path.join(__dirname, '..', 'content', 'posts');
const pagesDir = path.join(__dirname, '..', 'content', 'pages');
const BASE_PATH = '/bornbytheword-blog';
const SITE_ORIGIN = 'https://bichay-theo.github.io';

function processDir(currentDir) {
  if (!fs.existsSync(currentDir)) return;
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name !== '_next') {
        processDir(fullPath);
      }
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.html') &&
      entry.name !== 'index.html' &&
      entry.name !== '404.html' &&
      entry.name !== '_not-found.html'
    ) {
      const baseName = entry.name.replace(/\.html$/, '');
      const subDir = path.join(currentDir, baseName);
      const targetIndex = path.join(subDir, 'index.html');

      if (!fs.existsSync(subDir)) {
        fs.mkdirSync(subDir, { recursive: true });
      }

      if (!fs.existsSync(targetIndex)) {
        fs.copyFileSync(fullPath, targetIndex);
      }
    }
  }
}

function buildRedirectHtml(targetSubpath) {
  const cleanSubpath = targetSubpath.replace(/^\/+/, '');
  const fullTarget = `${BASE_PATH}/${cleanSubpath}`;
  const canonicalUrl = `${SITE_ORIGIN}${fullTarget}`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>جارٍ التحويل... | شاء فولدنا بكلمة الحق</title>
  <link rel="canonical" href="${canonicalUrl}" />
  <meta name="robots" content="noindex" />
  <meta http-equiv="refresh" content="0; url=${fullTarget}" />
  <script>
    window.location.replace(${JSON.stringify(fullTarget)} + window.location.search + window.location.hash);
  </script>
</head>
<body style="font-family: system-ui, sans-serif; text-align: center; padding: 3rem; direction: rtl;">
  <p>جارٍ التحويل إلى المقال... <a href="${fullTarget}">اضغط هنا إن لم يتم تحويلك تلقائياً</a>.</p>
</body>
</html>
`;
}

function writeRedirectRoute(fromRelPath, toRelPath) {
  const cleanFrom = fromRelPath.replace(/^\/+|\/+$/g, '');
  if (!cleanFrom) return false;

  const htmlFile = path.join(outDir, `${cleanFrom}.html`);
  const dirIndexFile = path.join(outDir, cleanFrom, 'index.html');

  // Never overwrite an actual built route
  if (fs.existsSync(htmlFile) || fs.existsSync(dirIndexFile)) {
    return false;
  }

  const html = buildRedirectHtml(toRelPath);
  fs.mkdirSync(path.dirname(htmlFile), { recursive: true });
  fs.writeFileSync(htmlFile, html, 'utf8');

  fs.mkdirSync(path.dirname(dirIndexFile), { recursive: true });
  fs.writeFileSync(dirIndexFile, html, 'utf8');
  return true;
}

function getArabicSlugs(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.md') && !/\.(am|sw|shi|kab|tmh|mas|yo)\.md$/.test(f))
    .map((f) => f.replace(/\.md$/, '').replace(/\s+/g, '-'));
}

// 1. Create trailing-slash index.html fallbacks for all Next.js exported pages
processDir(outDir);

// 2. Generate /post/<slug> (and /posts/<slug>) redirects for every published post
//    Rescues social media / Facebook Reel / YouTube video captions using /post/<slug>/
const postSlugs = getArabicSlugs(postsDir);
const pageSlugs = getArabicSlugs(pagesDir);
let redirectCount = 0;

for (const slug of postSlugs) {
  if (writeRedirectRoute(`post/${slug}`, slug)) redirectCount++;
  if (writeRedirectRoute(`posts/${slug}`, slug)) redirectCount++;
}

for (const slug of pageSlugs) {
  if (writeRedirectRoute(`post/${slug}`, `p/${slug}`)) redirectCount++;
  if (writeRedirectRoute(`page/${slug}`, `p/${slug}`)) redirectCount++;
}

// 3. Legacy Blogger slugs (from pre-SEO rename tweets & bookmarks) and historical slug aliases
const LEGACY_REDIRECTS = {
  'blog-post': 'agape-and-phileo',
  'blog-post_1': 'seal-of-god-and-mark-of-beast',
  'blog-post_3': 'past-tense-fallacy',
  'blog-post_10': 'perfecting-the-saints',
  'blog-post_11': 'human-failure-and-new-covenant-sufficiency',
  'blog-post_14': 'fragmenting-the-biblical-text',
  'blog-post_15': 'historicity-of-gospels-and-early-dating',
  'blog-post_18': 'jesus-the-true-vine',
  'blog-post_20': 'how-to-understand-covenant',
  'blog-post_23': 'power-of-gospel-dynamis',
  'blog-post_25': 'harmony-between-written-and-incarnate-word',
  'blog-post_26': 'knowing-god-trinity-fellowship-1',
  'blog-post_38': 'document-vs-author-covenant-error',
  'blog-post_50': 'freedom-of-abiding-vs-knowledge',
  'blog-post_57': 'i-can-do-all-things',
  'blog-post_62': 'ekklesia',
  'blog-post_66': 'is-theology-a-western-invention',
  'blog-post_98': 'definite-article-fallacy',
  'blog-post_152': 'jesus-is-lord',
  'blog-post_523': 'human-utility-vs-gods-glory-in-christ',
  'blog-post_837': 'kingdom-of-god',
  // Historical frontmatter & wb_ slug aliases
  'wb_penal-substitution-17-adoption': 'penal-substitution-17-adoption',
  'penal-substitution-12-reconciliation-1': 'penal-substitution-12-reconciliation',
  'penal-substitution-18-three-theories': 'wb_penal-substitution-18-packer-three-theories',
  'penal-substitution-19-mystery-model': 'wb_penal-substitution-19-packer-mystery-model',
  'penal-substitution-20-retribution-solidarity': 'wb_penal-substitution-20-packer-retribution-solidarity',
  'penal-substitution-21-salvation-love': 'wb_penal-substitution-21-packer-salvation-love',
  'the-secret-of-oral-tradition-identity-and-early-church': 'oral-tradition-and-early-church',
  'ai-and-the-old-man-theological-reflection': 'ai-and-the-old-man',
};

for (const [legacySlug, targetSlug] of Object.entries(LEGACY_REDIRECTS)) {
  if (writeRedirectRoute(legacySlug, targetSlug)) redirectCount++;
  if (writeRedirectRoute(`post/${legacySlug}`, targetSlug)) redirectCount++;
}

console.log(`[postbuild] Trailing slash fallbacks and ${redirectCount} static redirect routes created successfully.`);
