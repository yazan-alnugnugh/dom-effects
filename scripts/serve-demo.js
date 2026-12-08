import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav' };
const port = Number(process.env.DOM_EFFECTS_PORT || 4173);
const allowed = ['dist/demo', 'src', 'dist/docs'].map(folder => resolve(root, folder) + sep);

createServer(async (request, response) => {
    try {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        if (pathname === '/') {
            response.writeHead(302, { Location: '/demo/' }).end();
            return;
        }
        if (pathname === '/docs') {
            response.writeHead(302, { Location: '/docs/' }).end();
            return;
        }
        const route = pathname === '/docs/' ? '/docs/index.html' : pathname;
        const path = route === '/demo/' ? '/dist/demo/index.html'
            : route.startsWith('/docs/') || route.startsWith('/demo/') ? '/dist' + route : route;
        const file = resolve(root, '.' + path);

        if (!allowed.some(prefix => file.startsWith(prefix)) || !mime[extname(file)]) {
            response.writeHead(404).end('Not found');
            return;
        }
        const data = await readFile(file);
        response.writeHead(200, { 'Content-Type': mime[extname(file)] }).end(data);
    } catch {
        response.writeHead(404).end('Not found');
    }
}).listen(port, '127.0.0.1', () => console.log('Demo at http://127.0.0.1:' + port + '/'));
