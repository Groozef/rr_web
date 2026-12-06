'use client';

import { useState } from 'react';
import { T, useLang, useTr } from './ctx';
import { buildPhone, COUNTRIES, countryById, formatLocal, isComplete, localDigits, VIA, type Via } from '@/lib/phone';

const VIA_LABEL: Record<Via, string> = { whatsapp: 'WhatsApp', telegram: 'Telegram', viber: 'Viber', call: 'Только звонки' };

/** Телефон с кодом страны (по умолчанию +7), маской набора и выбором, где на этом номере можно написать. */
export function PhoneField({ onChange, via, onVia }: { onChange: (phone: string, complete: boolean) => void; via: Via[]; onVia: (v: Via[]) => void }) {
  const { lang } = useLang();
  const tr = useTr();
  const [cid, setCid] = useState('kz');
  const [digits, setDigits] = useState('');
  const country = countryById(cid);

  const push = (c: typeof country, d: string) => onChange(buildPhone(c, d), isComplete(c, d));

  return (
    <div className="phone">
      <label className="field-label"><T ru="Номер телефона" />
        <div className="phone-row">
          <select className="input phone-cc" aria-label={tr('Страна')} value={cid} onChange={(e) => { const c = countryById(e.target.value); setCid(c.id); const d = localDigits(c, digits); setDigits(d); push(c, d); }}>
            {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.flag} +{c.code} {lang === 'en' ? c.nameEn : c.name}</option>)}
          </select>
          <span className="phone-prefix" aria-hidden="true">+{country.code}</span>
          <input
            className="input phone-num" type="tel" inputMode="tel" autoComplete="tel-national" required
            value={formatLocal(country, digits)} placeholder={formatLocal(country, '7771234567'.padEnd(country.len, '0').slice(0, country.len))}
            aria-invalid={digits.length > 0 && !isComplete(country, digits)}
            onChange={(e) => { const d = localDigits(country, e.target.value); setDigits(d); push(country, d); }}
          />
        </div>
      </label>
      {digits.length > 0 && !isComplete(country, digits) && <div className="phone-hint"><T ru="Введите номер полностью" /></div>}
      <ViaChips via={via} onVia={onVia} />
    </div>
  );
}

/** Где удобнее общаться: приложения, которые есть на номере. */
export function ViaChips({ via, onVia }: { via: Via[]; onVia: (v: Via[]) => void }) {
  const tr = useTr();
  const toggleVia = (v: Via) => onVia(via.includes(v) ? via.filter((x) => x !== v) : [...via, v]);
  return (
    <div className="field-label">
      <span><T ru="Где вам удобнее общаться? Отметьте приложения, которые есть на этом номере" /></span>
      <div className="chips" role="group">
        {VIA.map((v) => <button key={v} type="button" className="chip" aria-pressed={via.includes(v)} onClick={() => toggleVia(v)}>{v === 'call' ? tr(VIA_LABEL[v]) : VIA_LABEL[v]}</button>)}
      </div>
    </div>
  );
}
