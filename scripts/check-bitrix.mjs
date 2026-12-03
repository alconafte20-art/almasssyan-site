#!/usr/bin/env node
/**
 * Проверка входящего вебхука Битрикс24 — ничего не создаёт в CRM.
 *
 *   npm run check:bitrix
 *
 * Читает BITRIX24_WEBHOOK_URL из .env.local (или из окружения) и вызывает
 * crm.settings.mode.get: метод только читает режим CRM. Если ответ пришёл —
 * у вебхука есть права «CRM», и заявки с сайта будут создаваться лидами.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function readEnvFile(name) {
  try {
    const text = await readFile(path.join(ROOT, name), 'utf8');
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
    return out;
  } catch {
    return {};
  }
}

const env = { ...(await readEnvFile('.env')), ...(await readEnvFile('.env.local')), ...process.env };
const raw = env.BITRIX24_WEBHOOK_URL;

if (!raw) {
  console.log('BITRIX24_WEBHOOK_URL не задан. Добавьте его в almasssyan-site/.env.local (образец — .env.example).');
  process.exit(1);
}

const match = raw.trim().match(/^((?:https:\/\/[^/\s]+|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)\/rest\/\d+\/[^/\s]+)/i);
if (!match) {
  console.log('Адрес не похож на входящий вебхук. Нужен вид: https://портал.bitrix24.kz/rest/1/ключ/');
  process.exit(1);
}
const base = match[1];
const portal = new URL(base).host;

try {
  const res = await fetch(`${base}/crm.settings.mode.get.json`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const reason = [data.error, data.error_description].filter(Boolean).join(': ') || `HTTP ${res.status}`;
    console.log(`Портал ${portal} ответил ошибкой: ${reason}`);
    if (data.error === 'insufficient_scope') console.log('У вебхука нет прав «CRM (crm)». Отредактируйте вебхук и отметьте CRM.');
    if (res.status === 401 || /invalid|expired|not found/i.test(reason)) console.log('Похоже, ключ вебхука неверный или вебхук удалён.');
    process.exit(1);
  }
  const mode = data.result === 2 ? 'простой (без лидов — Битрикс24 сам превратит заявку в сделку)' : 'классический (с лидами)';
  console.log(`Вебхук работает. Портал: ${portal}. Режим CRM: ${mode}.`);
  console.log('Заявки с сайта будут создаваться в CRM с источником «Веб-сайт».');
} catch (err) {
  console.log(`Не удалось связаться с ${portal}: ${err.message}`);
  process.exit(1);
}
