// pkc-js reads `window` while it loads. Import this first in a worker, where the same globals live on `self`.
Object.assign(globalThis, { window: globalThis });
