// The public address of the hosted reader. Link previews and canonical links need absolute URLs, so a self-hosted
// copy that wants its own should change this before building. Everything else uses relative paths.
export const siteOrigin = 'https://infinipedia.net';
export const repository = 'https://github.com/bitsocialnet/infinipedia';

// Question pages are plain files with a real address. The reader itself stays behind the # so any static host can serve it.
export const questionPath = (slug: string) => `q/${slug}/`;
// The reader links to the model comparison without loading its data. A test keeps the count right.
export const modelsPath = questionPath('open-source-ai');
export const modelCount = 10;

// The communities we run. Everyone else's address comes from its owner. Open-source AI publishes a point of view, and
// generalDiscussion takes a discussion about any article.
export const openSourceAi = { name: 'Open-source AI', address: '12D3KooWJzVnrZWMcRN9zKF38no7g25V4J9jKtMWBEUYqaxKq5eZ' };
export const generalDiscussion = { name: 'Infinipedia Discussion', address: '12D3KooWEeVB45mSbAXpkQVRwBT6AQz6XEq8TgFzfd1ttm5U2pUd' };
