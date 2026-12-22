import { decode, encode } from './base64url.ts';

// Keep both compressed links and their uncompressed documents bounded on receipt.
export const maxToken = 32000;
const maxDocument = 96 * 1024;

export async function packLink(data: Uint8Array<ArrayBuffer>, tooLong: string) {
  if (data.length > maxDocument) throw new Error(tooLong);
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  if (compressed.length > maxToken * 0.75) throw new Error(tooLong);
  return encode(compressed);
}

export async function unpackLink<T>(token: string): Promise<T> {
  if (!token || token.length > maxToken) throw new Error('Invalid link size.');
  const input = new Blob([decode(token)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await input.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxDocument) {
      await input.cancel();
      throw new Error('Invalid link size.');
    }
    chunks.push(value);
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await new Blob(chunks).arrayBuffer())) as T;
}
