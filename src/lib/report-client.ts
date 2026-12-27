// Article names and shared editions can contain private text. Report only the section.
export function pageKind(hash = location.hash): string {
  const section = /^#\/([^/?#]+)/.exec(hash)?.[1];
  switch (section) {
    case 'wiki':
      return 'Article';
    case 'discover':
      return 'Discover';
    case 'groups':
      return 'Groups';
    case 'library':
      return 'Library';
    case 'publish':
      return 'Publish';
    case 'edition':
      return 'Edition';
    case 'v':
      return 'Version';
    default:
      return 'Home';
  }
}

// The reader's account belongs to an isolated worker. A report needs neither
// that identity nor a persistent database. Load its transport only on send.
export async function connectReporter(signal: AbortSignal) {
  const { default: PKC } = await import('@pkcprotocol/pkc-js');
  signal.throwIfAborted();
  const pkc = await PKC({
    ipfsGatewayUrls: ['https://ipfsgateway.xyz', 'https://gateway.routing.lol', 'https://gateway.routerofbitsocial.xyz'],
    pubsubKuboRpcClientsOptions: ['https://pubsubprovider.xyz/api/v0', 'https://pubsub.routing.lol/api/v0'],
    kuboRpcClientsOptions: [],
    httpRoutersOptions: [],
    nameResolvers: [],
    resolveAuthorNames: false,
    validatePages: true,
    noData: true,
  });
  // Only surface the publication result, never raw provider messages.
  pkc.on('error', () => {});
  return { pkc, release: () => pkc.destroy() };
}
