// Сортировщик входящих сообщений: что это — заявка на банкет, бронь в рестобаре, вопрос, спам.
// Сначала правила (быстро, бесплатно, предсказуемо). Спорное остаётся в «Разобрать» и решается человеком.
export type Category = 'lead_banquet' | 'lead_resto' | 'question' | 'existing' | 'spam' | 'other';

export const CATEGORY_LABEL: Record<Category, string> = {
  lead_banquet: 'Заявка на банкет',
  lead_resto: 'Рестобар: бронь',
  question: 'Вопрос',
  existing: 'Действующий клиент',
  spam: 'Спам и реклама',
  other: 'Прочее',
};

export type Verdict = { category: Category; confidence: number; why: string };

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
const has = (t: string, words: string[]) => words.filter((w) => t.includes(w));

const SPAM = ['подписывайся', 'подпишись', 'заработок', 'удаленная работа', 'удаленка', 'инвестиц', 'казино', 'ставки', 'криптовалют', 'продвижение аккаунта', 'накрутка', 'займ', 'кредит под', 'розыгрыш', 'http://', 'https://', 'bit.ly', 't.me/', 'работа на дому', 'предлагаем сотрудничество', 'раскрутка'];
const BANQUET = ['банкет', 'свадьб', 'той', 'юбилей', 'мерейтой', 'выпускной', 'корпоратив', 'никах', 'сундет', 'сүндет', 'кыз ұзату', 'қыз ұзату', 'тусаукесер', 'день рождения', 'мероприят', 'большой зал', 'малый зал', 'сколько гостей'];
const PRICE = ['сколько стоит', 'цена', 'цены', 'стоимость', 'прайс', 'меню', 'тариф', 'свободн', 'дата', 'даты', 'забронировать', 'бронь', 'забронир'];
const RESTO = ['столик', 'стол на', 'забронировать стол', 'бронь стола', 'рестобар', 'лаундж', 'lounge', 'кальян', 'ужин', 'доставка', 'на двоих', 'на четверых', 'на вечер'];
const EXISTING = ['мой договор', 'по договору', 'аванс', 'предоплат', 'оплатил', 'перевел', 'перенести дату', 'отменить', 'мы уже', 'наш банкет', 'наша дата'];
const DATE_RE = /\b(\d{1,2})[./](\d{1,2})([./]\d{2,4})?\b|\b(\d{1,2})\s?(янв|фев|мар|апр|мая|май|июн|июл|авг|сен|окт|ноя|дек)/;
const GUESTS_RE = /\b(\d{2,3})\s?(чел|гост|персон)|\bна\s(\d{2,3})\b/;

/** Определяет категорию по тексту. Уверенность 0–100: меньше 60 значит «пусть посмотрит человек». */
export function classify(text: string): Verdict {
  const t = norm(text);
  if (t.length < 2) return { category: 'other', confidence: 20, why: 'пустое сообщение' };

  const spam = has(t, SPAM);
  if (spam.length >= 2 || (spam.length === 1 && t.length > 160)) return { category: 'spam', confidence: 85, why: `реклама: ${spam.join(', ')}` };

  const existing = has(t, EXISTING);
  if (existing.length) return { category: 'existing', confidence: 70, why: `про действующий договор: ${existing.join(', ')}` };

  const banquet = has(t, BANQUET);
  const price = has(t, PRICE);
  const hasDate = DATE_RE.test(t);
  const hasGuests = GUESTS_RE.test(t);
  const resto = has(t, RESTO);

  let score = banquet.length * 25 + price.length * 12 + (hasDate ? 18 : 0) + (hasGuests ? 25 : 0);
  if (banquet.length && (hasDate || hasGuests)) score += 15;
  if (score >= 60 && banquet.length) return { category: 'lead_banquet', confidence: Math.min(95, score), why: [...banquet, ...price, hasDate ? 'дата' : '', hasGuests ? 'число гостей' : ''].filter(Boolean).join(', ') };

  if (resto.length && !banquet.length && (hasDate || /\bстол|\bстолик|\bброн/.test(t))) return { category: 'lead_resto', confidence: 70, why: `рестобар: ${resto.join(', ')}` };

  if (price.length || banquet.length) return { category: 'question', confidence: 55, why: `вопрос: ${[...price, ...banquet].join(', ')}` };
  if (/^(здравствуйте|привет|добрый|салем|сәлем|ассалам|hello|hi)\W*$/.test(t)) return { category: 'other', confidence: 40, why: 'только приветствие' };
  return { category: 'other', confidence: 30, why: 'не распознано' };
}

/** Нужна ли срочная реакция менеджера. */
export const isLead = (c: Category) => c === 'lead_banquet' || c === 'lead_resto';
