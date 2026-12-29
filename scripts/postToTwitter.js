const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { TwitterApi } = require('twitter-api-v2');

function fileNameToRouteSlug(fileName) {
  return fileName
    .replace(/\.md$/, '')
    .replace(/\.(am|sw|shi|kab|tmh|mas|yo)$/, '')
    .replace(/\s+/g, '-');
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Error: No file path provided.');
    process.exit(1);
  }

  // Skip translated non-Arabic files so Twitter workflow only posts Arabic primary articles
  if (/\.(am|sw|shi|kab|tmh|mas|yo)\.md$/.test(filePath)) {
    console.log(`Skipping translated post: ${filePath}`);
    process.exit(0);
  }

  const fullPath = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) {
    console.error(`Error: File not found at ${fullPath}`);
    process.exit(1);
  }

  const fileContent = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(fileContent);
  const routeSlug = fileNameToRouteSlug(path.basename(fullPath));

  if (!data.title) {
    console.error('Error: Missing title in frontmatter.');
    process.exit(1);
  }

  // Initialize Twitter Client
  const client = new TwitterApi({
    appKey: process.env.TWITTER_API_KEY,
    appSecret: process.env.TWITTER_API_SECRET,
    accessToken: process.env.TWITTER_ACCESS_TOKEN,
    accessSecret: process.env.TWITTER_ACCESS_SECRET,
  });

  const rwClient = client.readWrite;

  const blogBaseUrl = 'https://bichay-theo.github.io/bornbytheword-blog';
  const postUrl = `${blogBaseUrl}/${routeSlug}`;

  // Extract a short excerpt from the content
  const paragraphs = content
    .split('\n')
    .map((p) => p.trim())
    .filter(
      (p) =>
        p.length > 0 &&
        !p.startsWith('#') &&
        !p.startsWith('>') &&
        !p.startsWith('!') &&
        !p.startsWith('<') &&
        !p.startsWith('-') &&
        !p.startsWith('*')
    );

  let excerpt = '';
  const substantialParagraph = paragraphs.find((p) => p.length > 100);
  const targetParagraph = substantialParagraph || (paragraphs.length > 0 ? paragraphs[0] : null);

  if (targetParagraph) {
    const rawText = targetParagraph.replace(/\[(.*?)\]\(.*?\)/g, '$1').replace(/<[^>]*>?/gm, '');
    excerpt = rawText.length > 180 ? rawText.substring(0, 177) + '...' : rawText;
  }

  const tweetText = `مقال لاهوتي جديد: ${data.title}\n\n${excerpt ? excerpt + '\n\n' : ''}لقراءة الدراسة كاملة تفضل بزيارة المدونة:\n${postUrl}`;

  const mediaIds = [];

  // Upload image if it exists
  if (data.image) {
    const imageLocalPath = path.join(process.cwd(), 'public', data.image.replace(/^\//, ''));
    if (fs.existsSync(imageLocalPath)) {
      try {
        console.log(`Uploading image to Twitter: ${imageLocalPath}`);
        const mediaId = await rwClient.v1.uploadMedia(imageLocalPath);
        mediaIds.push(mediaId);
      } catch (err) {
        console.error('Error uploading media:', err);
      }
    } else {
      console.warn(`Warning: Image not found at ${imageLocalPath}`);
    }
  }

  try {
    console.log('Posting tweet...');
    const tweetOptions = { text: tweetText };
    if (mediaIds.length > 0) {
      tweetOptions.media = { media_ids: mediaIds };
    }
    const response = await rwClient.v2.tweet(tweetOptions);
    console.log('Successfully posted tweet!', response.data);
  } catch (err) {
    console.error('Error posting tweet:', err);
    process.exit(1);
  }
}

main();
