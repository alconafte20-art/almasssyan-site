/**
 * Отправка заявок в Битрикс24 через входящий вебхук.
 *
 * Вебхук: Битрикс24 → «Приложения» → «Разработчикам» → «Другое» → «Входящий вебхук»,
 * права доступа — «CRM (crm)». Адрес вида https://<портал>.bitrix24.kz/rest/<id>/<ключ>/
 * кладётся в переменную окружения BITRIX24_WEBHOOK_URL.
 *
 * Заявка создаётся лидом (crm.lead.add). Если портал работает в «простом режиме» CRM (без лидов),
 * Битрикс24 сам превращает лид в сделку — по документации REST.
 */

export type BitrixLead = {
  name: string;
  contact: string;
  country: string;
  interest: string;
  message: string;
  source: string;
  page: string;
};

/** Приводит адрес к виду https://портал/rest/<id>/<ключ> — даже если вставили его вместе с именем метода */
export function bitrixBase(raw: string | undefined): string | null {
  if (!raw) return null;
  // https — для настоящего портала; http разрешён только для локальной проверки (localhost)
  const m = raw.trim().match(/^((?:https:\/\/[^/\s]+|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)\/rest\/\d+\/[^/\s]+)/i);
  return m ? m[1] : null;
}

type BitrixResponse = { result?: unknown; error?: string; error_description?: string };

export async function bitrixCall(base: string, method: string, body: unknown, attempt = 1): Promise<BitrixResponse> {
  const res = await fetch(`${base}/${method}.json`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(8000),
  });
  const data = ((await res.json().catch(() => null)) ?? {}) as BitrixResponse;
  // при превышении лимита запросов Битрикс24 отвечает 503 QUERY_LIMIT_EXCEEDED — повторяем с паузой
  if (res.status === 503 && attempt < 3) {
    await new Promise((r) => setTimeout(r, 800 * attempt));
    return bitrixCall(base, method, body, attempt + 1);
  }
  if (!res.ok || data.error) {
    const reason = [data.error, data.error_description].filter(Boolean).join(': ') || `HTTP ${res.status}`;
    throw new Error(`bitrix24 ${method}: ${reason}`);
  }
  return data;
}

export async function sendLeadToBitrix(lead: BitrixLead, siteUrl: string): Promise<boolean | null> {
  const base = bitrixBase(process.env.BITRIX24_WEBHOOK_URL);
  if (!base) {
    if (process.env.BITRIX24_WEBHOOK_URL) throw new Error('bitrix24: BITRIX24_WEBHOOK_URL не похож на адрес входящего вебхука');
    return null;
  }

  const pageUrl = `${siteUrl.replace(/\/$/, '')}${lead.page}`;
  const comments = [
    lead.interest && `Интересует: ${lead.interest}`,
    lead.country && `Страна доставки: ${lead.country}`,
    lead.message && `Комментарий: ${lead.message}`,
    `Контакт для WhatsApp: ${lead.contact}`,
    `Страница: ${pageUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  const data = await bitrixCall(base, 'crm.lead.add', {
    fields: {
      TITLE: `Сайт: ${lead.interest || 'заявка'} — ${lead.name}`.slice(0, 255),
      NAME: lead.name,
      PHONE: [{ VALUE: lead.contact, VALUE_TYPE: 'MOBILE' }],
      ADDRESS_COUNTRY: lead.country || undefined,
      COMMENTS: comments,
      SOURCE_ID: process.env.BITRIX24_SOURCE_ID || 'WEB',
      SOURCE_DESCRIPTION: `Сайт Almasssyan · ${lead.source}`,
      // ответственный: id сотрудника в Битрикс24 (необязательно)
      ...(process.env.BITRIX24_ASSIGNED_BY_ID ? { ASSIGNED_BY_ID: Number(process.env.BITRIX24_ASSIGNED_BY_ID) } : {}),
    },
    params: { REGISTER_SONET_EVENT: 'Y' },
  });
  if (!data.result) throw new Error('bitrix24 crm.lead.add: пустой ответ');
  return true;
}
