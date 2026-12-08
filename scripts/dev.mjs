// npm run dev: builds the wiring and keeps it current, rebuilds Angular on change, and restarts the server after
// each rebuild. Refresh the browser to see changes.
import { spawn } from 'node:child_process';
import { readdirSync, rmSync, statSync, watch } from 'node:fs';
import { join } from 'node:path';
import { register } from './registry.mjs';

const refresh = () => register().catch(e => console.error(e.message));
await refresh();
let timer;
for (const dir of ['core', 'features']) {
  watch(dir, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 300);
  });
}

rmSync('dist', { recursive: true, force: true });
const build = spawn(process.execPath, ['node_modules/@angular/cli/bin/ng.js', 'build', '--watch', '--configuration', 'development'], { stdio: 'inherit' });

// When the server bundle was last written, or 0 while it isn't there.
function built() {
  try {
    statSync('dist/client/index.csr.html');
    statSync('dist/server/main.server.mjs');
    return Math.max(...readdirSync('dist/server').map(name => statSync(join('dist/server', name)).mtimeMs));
  } catch {
    return 0;
  }
}
let server;
let running = 0;
setInterval(() => {
  const latest = built();
  if (!latest || latest === running) return;
  running = latest;
  const start = () => { server = spawn(process.execPath, ['--enable-source-maps', 'app/backend/server.ts'], { stdio: 'inherit' }); };
  if (server && server.exitCode === null && server.signalCode === null) server.once('exit', start).kill();
  else start();
}, 500);

const stop = code => { server?.kill(); build.kill(); process.exit(code ?? 0); };
build.on('exit', stop);
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
