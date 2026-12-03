'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { site, waLink } from '@/content/site';
import { Button } from '@/components/ui/Button';
import { Stamp } from '@/components/ui/Stamp';
import { TLink } from '@/components/core/Transition';
import styles from './LeadForm.module.css';

type Props = {
  /** что интересует — подставляется на странице автомобиля */
  interest?: string;
  /** откуда заявка: 'home' | 'contacts' | 'car:<id>' */
  source: string;
  submitLabel?: string;
  /** цвет кнопок под фон секции */
  buttonVariant?: 'signal' | 'light' | 'ink';
};

type Errors = Partial<Record<'name' | 'contact' | 'consent', string>>;
type Status = 'idle' | 'sending' | 'success' | 'error';

const OTHER = 'Другая страна';
/** true в статической сборке для GitHub Pages (npm run build:pages) */
const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1';

export function LeadForm({ interest = '', source, submitLabel = 'Отправить заявку', buttonVariant = 'signal' }: Props) {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [waText, setWaText] = useState('');

  const validate = (data: FormData): Errors => {
    const e: Errors = {};
    const name = String(data.get('name') ?? '').trim();
    const contact = String(data.get('contact') ?? '').trim();
    if (name.length < 2) e.name = 'Напишите, как к вам обращаться';
    if (contact.replace(/\D/g, '').length < 7) e.contact = 'Укажите номер с кодом страны — на него ответим в WhatsApp';
    if (!data.get('consent')) e.consent = 'Нужно согласие на обработку данных';
    return e;
  };

  const onSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (status === 'sending') return;
    const form = ev.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"] input');
      // фокус после перерисовки, когда aria-invalid уже проставлен
      requestAnimationFrame(() => (form.querySelector<HTMLElement>('[aria-invalid="true"]') ?? first)?.focus());
      return;
    }

    const payload = {
      name: String(data.get('name') ?? '').trim(),
      contact: String(data.get('contact') ?? '').trim(),
      country: String(data.get('country') ?? '').trim(),
      interest: String(data.get('interest') ?? '').trim(),
      message: String(data.get('message') ?? '').trim(),
      website: String(data.get('website') ?? ''), // ловушка для ботов
      source,
      page: window.location.pathname,
    };

    const lines = [
      'Здравствуйте! Заявка с сайта Almasssyan.',
      `Имя: ${payload.name}`,
      payload.country ? `Страна: ${payload.country}` : '',
      payload.interest ? `Интересует: ${payload.interest}` : '',
      payload.message ? `Комментарий: ${payload.message}` : '',
    ].filter(Boolean);
    setWaText(lines.join('\n'));

    // Статическая версия (GitHub Pages): сервера заявок нет — отправляем заявку через WhatsApp
    if (STATIC_EXPORT) {
      window.open(waLink(site.contacts.manager.whatsapp, lines.join('\n')), '_blank', 'noopener');
      setStatus('success');
      form.reset();
      return;
    }

    setStatus('sending');
    setFailure('');
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Не удалось отправить заявку');
      setStatus('success');
      form.reset();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Не удалось отправить заявку');
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <div className={styles.done} role="status" aria-live="polite">
        <Stamp top="收到" bottom="Принято" size="lg" className={styles.doneStamp} />
        <h3 className={`display ${styles.doneTitle}`}>{STATIC_EXPORT ? 'Почти готово' : 'Заявка у нас'}</h3>
        <p className={styles.doneText}>
          {STATIC_EXPORT
            ? 'Мы открыли WhatsApp с текстом заявки — нажмите «Отправить», и менеджер ответит. Если окно не открылось, нажмите кнопку ниже.'
            : 'Ответим в WhatsApp по номеру, который вы оставили. Чтобы было быстрее — продублируйте заявку менеджеру сами, текст уже готов.'}
        </p>
        <div className={styles.doneActions}>
          <Button href={waLink(site.contacts.manager.whatsapp, waText)} external variant={buttonVariant} size="lg">
            Открыть WhatsApp
          </Button>
          <button type="button" className={`mono ${styles.again}`} onClick={() => setStatus('idle')}>
            Отправить ещё одну
          </button>
        </div>
      </div>
    );
  }

  const id = (name: string) => `${uid}-${name}`;

  return (
    <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate aria-busy={status === 'sending'}>
      <div className={styles.row}>
        <div className={styles.field} data-invalid={!!errors.name}>
          <label htmlFor={id('name')} className="mono">
            Имя <span aria-hidden="true">*</span>
          </label>
          <input
            id={id('name')}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            placeholder="Как к вам обращаться"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? id('name-err') : undefined}
          />
          {errors.name && (
            <p id={id('name-err')} className={styles.error}>
              {errors.name}
            </p>
          )}
        </div>

        <div className={styles.field} data-invalid={!!errors.contact}>
          <label htmlFor={id('contact')} className="mono">
            WhatsApp / телефон <span aria-hidden="true">*</span>
          </label>
          <input
            id={id('contact')}
            name="contact"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={40}
            placeholder="+7 ..."
            aria-invalid={!!errors.contact}
            aria-describedby={errors.contact ? id('contact-err') : undefined}
          />
          {errors.contact && (
            <p id={id('contact-err')} className={styles.error}>
              {errors.contact}
            </p>
          )}
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={id('country')} className="mono">
            Страна доставки
          </label>
          <div className={styles.select}>
            <select id={id('country')} name="country" defaultValue="" autoComplete="country-name">
              <option value="">Не выбрано</option>
              {site.countries.map((c) => (
                <option key={c.code} value={c.name}>
                  {c.name}
                </option>
              ))}
              <option value={OTHER}>{OTHER}</option>
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor={id('interest')} className="mono">
            Что ищете
          </label>
          <input
            id={id('interest')}
            name="interest"
            type="text"
            maxLength={160}
            defaultValue={interest}
            placeholder="Марка, модель или бюджет"
          />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={id('message')} className="mono">
          Комментарий
        </label>
        <textarea id={id('message')} name="message" rows={2} maxLength={1200} placeholder="Год, цвет, комплектация, сроки — что важно" />
      </div>

      {/* поле-ловушка: люди его не видят, боты заполняют */}
      <div className={styles.hp} aria-hidden="true">
        <label>
          Не заполняйте это поле
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={styles.foot}>
        <div className={styles.consent} data-invalid={!!errors.consent}>
          <label className={styles.check}>
            <input
              name="consent"
              type="checkbox"
              required
              aria-invalid={!!errors.consent}
              aria-describedby={errors.consent ? id('consent-err') : undefined}
            />
            <span className={styles.box} aria-hidden="true" />
            <span>
              Согласен на обработку персональных данных по{' '}
              <TLink href="/privacy" className={styles.policy}>
                политике конфиденциальности
              </TLink>
            </span>
          </label>
          {errors.consent && (
            <p id={id('consent-err')} className={styles.error}>
              {errors.consent}
            </p>
          )}
        </div>

        <Button type="submit" variant={buttonVariant} size="lg" disabled={status === 'sending'}>
          {status === 'sending' ? 'Отправляем…' : submitLabel}
        </Button>
      </div>

      <div aria-live="assertive" className={styles.live}>
        {status === 'error' && (
          <p className={styles.fail}>
            {failure}. Напишите нам напрямую в{' '}
            <a href={waLink(site.contacts.manager.whatsapp, waText)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>{' '}
            — текст заявки уже подставлен.
          </p>
        )}
      </div>
    </form>
  );
}
