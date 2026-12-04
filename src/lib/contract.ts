// Шаблон договора на банкет. ЧЕРНОВИК: перед боевым использованием его должен проверить юрист
// (электронная подпись, ответственность, привязка к Правилам). Включается флагом CONTRACTS_ENABLED=1.
import { CONFIG } from './config';
import { fmt } from './pricing';

export const CONTRACT_VERSION = '2026-12-03-draft';

export type ContractTerms = {
  customerName: string; // ФИО заказчика полностью
  customerIin?: string;
  customerPhone: string;
  eventName: string;
  eventDate: string; // YYYY-MM-DD
  hallName: string;
  guests: number;
  menuName: string;
  menuPricePerGuest: number;
  extras: { label: string; price: number }[];
  total: number;
  paymentTerms: string; // аванс и сроки: договорённости менеджера с заказчиком
  specialTerms?: string; // особые условия (возврат, перенос и т. п.)
};

export type ContractSection = { h: string; p: string[] };

const L = CONFIG.legal;

export const formatDate = (iso: string) => iso.split('-').reverse().join('.');

export function buildContractBody(t: ContractTerms): ContractSection[] {
  const tables = Math.ceil(t.guests / 12);
  return [
    {
      h: '1. Стороны',
      p: [
        `${L.name}, БИН/ИИН ${L.bin}, в лице ${L.signatory} (далее — «Исполнитель»), и ${t.customerName}${t.customerIin ? `, ИИН ${t.customerIin}` : ''}, тел. ${t.customerPhone} (далее — «Заказчик»), заключили настоящий договор о нижеследующем.`,
      ],
    },
    {
      h: '2. Предмет договора',
      p: [
        `Исполнитель обязуется организовать и провести банкет («${t.eventName}») ${formatDate(t.eventDate)} в зале ${t.hallName} по адресу: ${L.address}, для ${t.guests} гостей (${tables} столов, не более 12 гостей за столом).`,
        `Меню: ${t.menuName}, ${fmt(t.menuPricePerGuest)} за гостя.`,
        t.extras.length
          ? `Дополнительные услуги: ${t.extras.map((e) => `${e.label} (${fmt(e.price)})`).join('; ')}.`
          : 'Дополнительные услуги: не заказаны.',
      ],
    },
    {
      h: '3. Стоимость и порядок оплаты',
      p: [
        `Общая стоимость услуг: ${fmt(t.total)}.`,
        `Порядок оплаты: ${t.paymentTerms}`,
        'Окончательный расчёт по итогам мероприятия производится в полном объёме в соответствии с Правилами проведения мероприятий.',
      ],
    },
    {
      h: '4. Правила и ответственность',
      p: [
        'Заказчик ознакомлен и согласен с «Правилами проведения мероприятий» и «Правилами и штрафными санкциями» Исполнителя, размещёнными на сайте, которые являются неотъемлемой частью договора.',
        ...(t.specialTerms ? [`Особые условия, согласованные сторонами: ${t.specialTerms}`] : []),
        'Стороны несут ответственность в соответствии с законодательством Республики Казахстан. Споры решаются путём переговоров, при недостижении согласия — в порядке, установленном законодательством.',
      ],
    },
    {
      h: '5. Электронная форма договора',
      p: [
        'Договор заключается в электронной форме. Заказчик подписывает его на сайте Исполнителя, нарисовав подпись и подтвердив согласие с условиями. Данные подписания (дата и время, IP-адрес, устройство, контрольная сумма текста договора) фиксируются.',
        'Стороны признают электронный документ, подписанный указанным способом, равнозначным документу на бумажном носителе.',
      ],
    },
    {
      h: '6. Реквизиты Исполнителя',
      p: [`${L.name}, БИН/ИИН ${L.bin}. Адрес: ${L.address}. Телефон: ${L.phone}. E-mail: ${L.email}.`],
    },
  ];
}

/**
 * Каноническая строка для контрольной суммы: ключи по алфавиту, undefined пропускается.
 * Нужна потому, что Postgres (JSONB) возвращает ключи в другом порядке, чем мы их записали.
 */
export function stable(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return '{' + Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}

export const contractFingerprint = (version: string, terms: unknown, body: unknown) => stable({ v: version, terms, body });
