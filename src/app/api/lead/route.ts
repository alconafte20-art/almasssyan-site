import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { site } from '@/content/site';
import { sendLeadToBitrix } from '@/lib/bitrix24';

/**
 * Приём заявок с сайта.
 *
 * Куда уходит заявка (настраивается переменными окружения в .env.local):
 *  • TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID — сообщение в Telegram-чат менеджеров;
 *  • BITRIX24_WEBHOOK_URL — входящий вебхук Битрикс24 (адрес вида https://<портал>/rest/<id>/<ключ>/):
 *    заявка создаётся лидом через метод crm.lead.add (см. src/lib/bitrix24.ts);
 *  • LEAD_WEBHOOK_URL — POST с JSON на любой другой вебхук (CRM, Make, n8n и т. п.);
 *  • всегда — строка в файле data/leads.jsonl (резервная копия на сервере).
 * Если ни один внешний канал не настроен, заявка всё равно сохраняется в файл.
 */

type Lead = {
  name: string;
  contact: string;
  country: string;
  interest: string;
  message: string;
  source: string;
  page: string;
};

const LIMITS: Record<keyof Lead, number> = {
  name: 80,
  contact: 40,
  country: 60,
  interest: 160,
  message: 1200,
  source: 60,
  page: 200,
};

// простое ограничение частоты: не больше 5 заявок за 10 минут с одного IP
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

function clean(value: unknown, max: number) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max);
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function sendTelegram(lead: Lead, receivedAt: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return null;
  const digits = lead.contact.replace(/\D/g, '');
  const text = [
    '<b>Новая заявка с сайта Almasssyan</b>',
    `Имя: ${escapeHtml(lead.name)}`,
    `Контакт: ${escapeHtml(lead.contact)}${digits.length >= 10 ? ` — https://wa.me/${digits}` : ''}`,
    lead.country && `Страна: ${escapeHtml(lead.country)}`,
    lead.interest && `Интересует: ${escapeHtml(lead.interest)}`,
    lead.message && `Комментарий: ${escapeHtml(lead.message)}`,
    `Источник: ${escapeHtml(lead.source)} (${escapeHtml(lead.page)})`,
    `Время: ${receivedAt}`,
  ]
    .filter(Boolean)
    .join('\n');
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`telegram ${res.status}`);
  return true;
}

async function sendWebhook(lead: Lead, receivedAt: string) {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return null;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...lead, receivedAt, site: 'almasssyan' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`webhook ${res.status}`);
  return true;
}

async function saveToFile(lead: Lead, receivedAt: string) {
  const dir = path.join(process.cwd(), 'data');
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, 'leads.jsonl'), JSON.stringify({ receivedAt, ...lead }) + '\n', 'utf8');
  return true;
}

export async function POST(request: Request) {
  const type = request.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) return json({ ok: false, error: 'Неверный формат запроса' }, 415);

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > 16_000) return json({ ok: false, error: 'Слишком большой запрос' }, 413);

  // защита от отправки с чужих сайтов
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) {
    return json({ ok: false, error: 'Запрос отклонён' }, 403);
  }

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
  if (rateLimited(ip)) return json({ ok: false, error: 'Слишком много заявок подряд, попробуйте позже' }, 429);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'Неверный формат запроса' }, 400);
  }

  // ловушка для ботов: делаем вид, что всё хорошо
  if (clean(body.website, 200)) return json({ ok: true });

  const lead = Object.fromEntries(
    (Object.keys(LIMITS) as (keyof Lead)[]).map((k) => [k, clean(body[k], LIMITS[k])]),
  ) as Lead;

  const errors: string[] = [];
  if (lead.name.length < 2) errors.push('Укажите имя');
  if (lead.contact.replace(/\D/g, '').length < 7) errors.push('Укажите номер телефона');
  if (errors.length) return json({ ok: false, error: errors.join('. ') }, 422);

  const receivedAt = new Date().toISOString();

  const results = await Promise.allSettled([
    sendTelegram(lead, receivedAt),
    sendLeadToBitrix(lead, site.url),
    sendWebhook(lead, receivedAt),
    saveToFile(lead, receivedAt),
  ]);
  const delivered = results.some((r) => r.status === 'fulfilled' && r.value === true);
  for (const r of results) if (r.status === 'rejected') console.error('[lead]', r.reason);

  if (!delivered) {
    return json({ ok: false, error: 'Не удалось сохранить заявку' }, 502);
  }
  return json({ ok: true });
}
