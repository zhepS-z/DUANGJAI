import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

/** Serves the build by the rules in vercel.json: real files first, then rewrites, then 404. Vercel itself is not involved. */
const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  outputDirectory: string;
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.txt': 'text/plain' };
const matches = (source: string, path: string) => new RegExp(`^${source}$`).test(path);
const file = (path: string) => {
  const full = normalize(join(config.outputDirectory, path === '/' ? 'index.html' : path));
  return full.startsWith(normalize(config.outputDirectory)) && existsSync(full) && statSync(full).isFile() ? full : null;
};

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url!, 'http://x').pathname);
  for (const rule of config.headers) if (matches(rule.source, path)) for (const { key, value } of rule.headers) response.setHeader(key, value);
  const rewrite = config.rewrites.find((r) => matches(r.source, path));
  const found = file(path) ?? (rewrite && file(rewrite.destination));
  if (!found) return void response.writeHead(404).end('NOT_FOUND');
  response.writeHead(200, { 'content-type': types[extname(found)] ?? 'application/octet-stream' }).end(readFileSync(found));
}).listen(Number(process.env.PORT ?? 4174));
