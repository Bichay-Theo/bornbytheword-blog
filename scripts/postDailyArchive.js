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
  const postsDir = path.resolve(process.cwd(), 'content', 'posts');
  const historyPath = path.resolve(process.cwd(), 'data', 'tweet-history.json');

  let history = [];
  if (fs.existsSync(historyPath)) {
    history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
  }

  // Only select primary Arabic posts (skip translated .<lang>.md files)
  const files = fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith('.md') && !/\.(am|sw|shi|kab|tmh|mas|yo)\.md$/.test(f));

  const unpublishedPosts = [];

  for (const file of files) {
    const fullPath = path.join(postsDir, file);
    const fileContent = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = matter(fileContent);
    const routeSlug = fileNameToRouteSlug(file);

    if (data && data.date) {
      const alreadyTweeted =
        history.includes(routeSlug) || (data.slug && history.includes(data.slug));
      if (!alreadyTweeted) {
        unpublishedPosts.push({
          file: fullPath,
          slug: routeSlug,
          title: data.title || routeSlug,
          date: new Date(data.date),
          image: data.image,
          content: content,
        });
      }
    }
  }

  if (unpublishedPosts.length === 0) {
    console.log('No unpublished posts found in the archive.');
    process.exit(0);
  }

  // Sort by date ascending (oldest first)
  unpublishedPosts.sort((a, b) => a.date - b.date);

  const postToPublish = unpublishedPosts[0];
  console.log(`Selected oldest unpublished post: ${postToPublish.slug} (Date: ${postToPublish.date})`);

  // Initialize Twitter Client
  const client = new TwitterApi({
    appKey: process.env.TWITTER_API_KEY,
    appSecret: process.env.TWITTER_API_SECRET,
    accessToken: process.env.TWITTER_ACCESS_TOKEN,
    accessSecret: process.env.TWITTER_ACCESS_SECRET,
  });

  const rwClient = client.readWrite;

  const blogBaseUrl = 'https://bichay-theo.github.io/bornbytheword-blog';
  const postUrl = `${blogBaseUrl}/${postToPublish.slug}`;

  // Extract a short excerpt from the content
  const paragraphs = postToPublish.content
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

  const tweetText = `مقال من الأرشيف: ${postToPublish.title}\n\n${excerpt ? excerpt + '\n\n' : ''}لقراءة الدراسة كاملة تفضل بزيارة المدونة:\n${postUrl}`;

  const mediaIds = [];

  // Upload image if it exists
  if (postToPublish.image) {
    const imageLocalPath = path.join(process.cwd(), 'public', postToPublish.image.replace(/^\//, ''));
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

    // Update history with canonical route slug
    history.push(postToPublish.slug);
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
    console.log('Updated tweet-history.json');
  } catch (err) {
    console.error('Error posting tweet:', err);
    process.exit(1);
  }
}

main();
