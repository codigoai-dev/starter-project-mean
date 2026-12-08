// Wiring for one request: API routes, sitemap, robots, and server-rendered pages. `ng build` bundles it.
import { existsSync, readFileSync } from 'node:fs';
import { ErrorHandler } from '@angular/core';
import { bootstrapApplication, type BootstrapContext } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import express, { type ErrorRequestHandler, type Request } from 'express';
import { HttpError } from '../../core/backend/http';
import { site } from '../../core/site';
import { pages } from '../../generated/features';
import { api, loaders } from '../../generated/server';
import { head as extraHead } from '../../generated/head';
import { App, providers, type State } from '../frontend/app';
import { pageHead } from '../frontend/meta';
import { getUser } from '../session';
import { robots, sitemap } from '../sitemap';

const toExpress = (path: string) => path.replace(/\[(\w+)\]/g, ':$1');
const escape = (text: string) => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function head(state: State, path: string) {
  const { title, description, canonical } = pageHead(state, path);
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    canonical ? `<link rel="canonical" href="${escape(canonical)}">` : '<meta name="robots" content="noindex, nofollow">',
    extraHead,
  ].join('\n  ');
}

const app = (state: State, errors: unknown[]) => (context: BootstrapContext) => bootstrapApplication(App, {
  // Angular only logs errors while drawing; collect them so a broken page answers 500.
  providers: [...providers(state), { provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } }],
}, context);

// Draws the page into the template's <app-root>.
async function render(document: string, state: State, url: string) {
  const errors: unknown[] = [];
  const html = await renderApplication(app(state, errors), { document, url });
  if (errors.length && state.status === 200) throw errors[0];
  return html;
}

export default app({ status: 404, route: '', data: null, params: {}, user: null }, []);

export function handler(template: string) {
  const router = express.Router();
  router.use(express.json(), express.urlencoded({ extended: false }));

  // Refuse changes sent from another website.
  // The sender must match this request's scheme, host and port, or the public SITE_URL (for HTTPS proxies).
  router.use('/api', (req, res, next) => {
    const origin = req.get('origin');
    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const from = origin && URL.parse(origin)?.origin;
    const trusted = [`${req.protocol}://${req.get('host')}`, site.url].map(address => URL.parse(address)?.origin);
    if (!safe && origin && (!from || !trusted.includes(from))) return void res.status(403).json({ error: 'Forbidden' });
    next();
  });
  for (const { path, module } of api) {
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      const run = module[method];
      if (run) router[method.toLowerCase() as 'get'](toExpress(path), run);
    }
  }
  router.use('/api', (_req, res) => void res.status(404).json({ error: 'Not found' }));

  router.get('/robots.txt', (_req, res) => void res.type('text/plain').send(robots()));
  router.get('/sitemap.xml', (_req, res) => void res.type('application/xml').send(sitemap()));
  // The bare-project manual. Delete welcome.html when you build the home page.
  if (existsSync('welcome.html')) router.get('/', (_req, res) => void res.type('html').send(readFileSync('welcome.html', 'utf8')));

  const send = async (req: Request, res: express.Response, state: State) => {
    res.vary('x-page');
    // In-place navigation asks for the page's data instead of HTML.
    if (req.get('x-page')) {
      return void res.status(state.status).set({ 'x-page': '1', 'cache-control': 'no-store' })
        .json({ state, head: pageHead(state, req.path) });
    }
    const json = JSON.stringify(state).replace(/</g, '\\u003c');
    const document = template
      .replace('<!--head-->', () => head(state, req.path))
      .replace('<!--app-->', '')
      .replace('<!--state-->', () => `<script type="application/json" id="state">${json}</script>`);
    const html = await render(document, state, req.path);
    res.status(state.status).type('html').send(html);
  };
  const blank = (status: number): State => ({ status, route: '', data: null, params: {}, user: null });

  // Fixed URLs first, then ones with [params].
  for (const { path } of [...pages].sort((a, b) => Number(a.path.includes('[')) - Number(b.path.includes('[')))) {
    router.get(toExpress(path), async (req, res) => {
      const params = req.params as Record<string, string>;
      const user = await getUser(req);
      const loaded = (await loaders[path]?.({ params, query: req.query, user, req })) ?? null;
      // Make ids and dates plain text, so server and browser render the same thing.
      const data = JSON.parse(JSON.stringify(loaded));
      await send(req, res, { status: 200, route: path, data, params, user });
    });
  }
  router.use(async (req, res) => send(req, res, blank(404)));

  const onError: ErrorRequestHandler = (error, req, res, next) => {
    const status: number = error instanceof HttpError ? error.status : error.status < 500 ? error.status : 500;
    if (status === 500) console.error(error);
    if (req.originalUrl.startsWith('/api/')) return void res.status(status).json({ error: 'Request failed' });
    send(req, res, blank([401, 403, 404].includes(status) ? status : 500)).catch(next);
  };
  router.use(onError);
  return router;
}
