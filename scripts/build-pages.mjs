#!/usr/bin/env node
/**
 * Статическая сборка для GitHub Pages → папка out/
 *
 *   npm run build:pages                         — локально (сайт в корне домена)
 *   PAGES_BASE_PATH=/almasssyan-site npm run build:pages   — как на github.io/<репозиторий>
 *
 * На время сборки убирает то, что требует сервера: приём заявок (/api/lead),
 * sitemap и robots (временной копии в поиске не место), затем всё возвращает.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STASH = path.join(ROOT, '.pages-stash');
const aside = ['src/app/api', 'src/app/sitemap.ts', 'src/app/robots.ts'];

mkdirSync(STASH, { recursive: true });
const moved = [];
let code = 1;
try {
  for (const rel of aside) {
    const from = path.join(ROOT, rel);
    if (!existsSync(from)) continue;
    const to = path.join(STASH, rel.replace(/[\\/]/g, '__'));
    renameSync(from, to);
    moved.push([to, from]);
  }

  const result = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['next', 'build'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, DEPLOY_TARGET: 'pages' },
  });
  code = result.status ?? 1;

  if (code === 0) {
    const out = path.join(ROOT, 'out');
    // Роутер Next.js при предзагрузке просит «плоские» имена (catalog/__next.catalog.__PAGE__.txt),
    // а экспорт кладёт эти файлы в подпапки (catalog/__next.catalog/__PAGE__.txt). На своём сервере Next
    // сопоставляет их сам, GitHub Pages — нет: копируем файлы под ожидаемые имена.
    let flattened = 0;
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (!entry.isDirectory()) continue;
        if (entry.name.startsWith('__next.')) {
          const files = readdirSync(full, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
          for (const f of files) {
            const rel = path.relative(full, path.join(f.parentPath ?? f.path, f.name));
            const flat = `${entry.name}.${rel.split(path.sep).join('.')}`;
            copyFileSync(path.join(full, rel), path.join(dir, flat));
            flattened += 1;
          }
        } else {
          walk(full);
        }
      }
    };
    walk(out);
    console.log(`Файлов предзагрузки для GitHub Pages: ${flattened}`);
    // временная витрина: не индексировать
    writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
    // GitHub Pages не должен прогонять сайт через Jekyll (иначе пропадёт папка _next)
    writeFileSync(path.join(out, '.nojekyll'), '');
    console.log('\nГотово: статическая версия в папке out/');
  }
} finally {
  for (const [stashed, original] of moved.reverse()) renameSync(stashed, original);
}
process.exit(code);
