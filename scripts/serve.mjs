// Serves dist/ under the base path, the way GitHub Pages does.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

export async function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const send = async (file, status) => {
      const body = await readFile(join('dist', normalize(file)));
      res.writeHead(status, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
    };
    try {
      if (!path.startsWith('/janusgate/')) throw new Error('outside the base path');
      const file = path.slice('/janusgate'.length);
      await send(file.endsWith('/') ? `${file}index.html` : file, 200);
    } catch {
      await send('/404.html', 404);
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { base: `http://127.0.0.1:${server.address().port}/janusgate/`, stop: () => server.close() };
}
