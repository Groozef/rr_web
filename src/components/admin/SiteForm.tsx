'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageField } from './ImageField';
import { SITE_DEFAULTS, formatKzPhone, type SiteSettings, type SiteKey } from '@/lib/site';

const PHONES: SiteKey[] = ['whatsappPhone', 'reservePhone', 'decorPhone'];

const GROUPS: { title: string; hint?: string; fields: { key: SiteKey; label: string; ph?: string }[] }[] = [
  { title: 'Телефоны и почта', fields: [
    { key: 'whatsappPhone', label: 'WhatsApp (кнопки «Написать»)', ph: '+7 777 123 45 67' },
    { key: 'reservePhone', label: 'Бронь и информация', ph: '+7 777 123 45 67' },
    { key: 'decorPhone', label: 'Decor Studio', ph: '+7 777 123 45 67' },
    { key: 'email', label: 'E-mail для обращений (пусто = не показывать)', ph: 'info@royalrose.kz' },
  ] },
  { title: 'Соцсети и карты', hint: 'Оставьте пустым, чтобы вернуть стандартную ссылку. Только ссылки с https://', fields: [
    { key: 'instagram', label: 'Instagram зала' },
    { key: 'instagramResto', label: 'Instagram рестобара' },
    { key: 'gis', label: '2ГИС: зал' },
    { key: 'gisReviews', label: '2ГИС: отзывы' },
    { key: 'gisResto', label: '2ГИС: рестобар' },
  ] },
  { title: 'Адрес и часы работы', fields: [
    { key: 'address', label: 'Адрес' },
    { key: 'hours', label: 'Часы работы' },
    { key: 'parking', label: 'Парковка' },
    { key: 'rating', label: 'Рейтинг 2ГИС (обновляется сам раз в сутки, если подключён ключ 2ГИС; можно поправить вручную)' },
    { key: 'ratingCount', label: 'Число оценок 2ГИС' },
  ] },
];

/** Настройки сайта: контакты, ссылки, адрес и логотип. Сохраняет всё одной кнопкой. */
export function SiteForm({ initial }: { initial: SiteSettings }) {
  const router = useRouter();
  const [v, setV] = useState<SiteSettings>(() => {
    const o = { ...initial };
    for (const k of PHONES) o[k] = formatKzPhone(o[k]);
    return o;
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = (Object.keys(v) as SiteKey[]).some((k) => v[k] !== (PHONES.includes(k) ? formatKzPhone(initial[k]) : initial[k]));

  async function save() {
    setBusy(true); setMsg(null);
    const payload: Record<string, string> = {};
    for (const k of Object.keys(v) as SiteKey[]) {
      if (v[k] === (PHONES.includes(k) ? formatKzPhone(initial[k]) : initial[k])) continue;
      // пустая ссылка или текст = вернуть стандартное значение
      payload[k] = v[k] === '' && k !== 'logoUrl' && k !== 'parking' && k !== 'email' ? SITE_DEFAULTS[k] : v[k];
    }
    const res = await fetch('/api/admin/site', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: (await res.json().catch(() => ({}))).error ?? 'Ошибка' });
    setMsg({ ok: true, text: 'Сохранено. На сайте изменения видны сразу.' });
    router.refresh();
  }

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <section className="panel">
        <h2 className="h3" style={{ marginTop: 0 }}>Логотип</h2>
        <p className="muted small">Показывается в шапке сайта. Лучше PNG с прозрачным фоном, высота около 100 px. «Убрать» вернёт стандартный логотип.</p>
        <div style={{ maxWidth: 280 }}>
          <ImageField value={v.logoUrl} onChange={(u) => setV({ ...v, logoUrl: u })} label="Логотип" ratio="3 / 1" contain />
        </div>
      </section>

      {GROUPS.map((g) => (
        <section key={g.title} className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>{g.title}</h2>
          {g.hint && <p className="muted small">{g.hint}</p>}
          <div style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
            {g.fields.map((f) => (
              <label key={f.key} className="field-label">{f.label}
                <input className="input" value={v[f.key]} placeholder={f.ph} inputMode={PHONES.includes(f.key) ? 'tel' : undefined} maxLength={PHONES.includes(f.key) ? 16 : undefined}
                  onChange={(e) => setV({ ...v, [f.key]: PHONES.includes(f.key) ? formatKzPhone(e.target.value) : e.target.value })} />
              </label>
            ))}
          </div>
        </section>
      ))}

      <div className="btn-row" style={{ alignItems: 'center', gap: 12 }}>
        <button className="btn" disabled={!dirty || busy} onClick={save}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
        {msg && <span className={msg.ok ? 'muted' : 'err'} role={msg.ok ? undefined : 'alert'}>{msg.text}</span>}
      </div>
    </div>
  );
}
