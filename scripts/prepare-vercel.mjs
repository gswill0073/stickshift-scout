import { mkdir, rename } from 'node:fs/promises';

const output = new URL('../dist/stickshift-scout/', import.meta.url);
await mkdir(new URL('shell/', output), { recursive: true });
await rename(new URL('browser/index.html', output), new URL('shell/index.html', output));
