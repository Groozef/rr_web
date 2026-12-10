import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { getCatalog } from '@/server/catalog';
import { sha } from '@/server/antispam';
import { logAdmin } from '@/server/adminlog';
import { contractsEnabled, requireAdmin } from '@/server/admin';
import { addonPrice } from '@/lib/pricing';
import { cleanPicks, picksSummary } from '@/lib/picks';
import { buildContractBody, contractFingerprint, CONTRACT_VERSION, type ContractTerms } from '@/lib/contract';

export const dynamic = 'force-dynamic';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Менеджер создаёт договор по заявке. Названия и цены берём из каталога по id, а не от клиента формы.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  if (!contractsEnabled()) return NextResponse.json({ error: 'Договоры выключены: включите CONTRACTS_ENABLED=1 после проверки шаблона юристом' }, { status: 403 });

  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });

  const cat = await getCatalog({ all: true });
  const set = cat.sets.find((s) => s.id === b.setId);
  const hall = cat.halls.find((h) => h.id === b.hallId && h.capacity);
  const guests = Math.round(Number(b.guests));
  const total = Math.round(Number(b.total));
  const customerName = str(b.customerName, 120);
  const customerPhone = str(b.customerPhone, 30);
  const eventDate = str(b.eventDate, 10);
  const paymentTerms = str(b.paymentTerms, 600);
  if (!set || !hall) return NextResponse.json({ error: 'Выберите меню и зал' }, { status: 400 });
  if (!(guests >= 1 && guests <= 2000)) return NextResponse.json({ error: 'Проверьте число гостей' }, { status: 400 });
  if (!(total > 0 && total < 500_000_000)) return NextResponse.json({ error: 'Проверьте сумму' }, { status: 400 });
  if (customerName.length < 3) return NextResponse.json({ error: 'Укажите ФИО заказчика' }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return NextResponse.json({ error: 'Укажите дату мероприятия' }, { status: 400 });
  if (!paymentTerms) return NextResponse.json({ error: 'Укажите условия оплаты' }, { status: 400 });

  const ids: string[] = Array.isArray(b.addonIds) ? b.addonIds.filter((x: unknown): x is string => typeof x === 'string') : [];
  const extras = cat.addons.filter((a) => ids.includes(a.id)).map((a) => ({ label: a.name, price: addonPrice(a, hall.id) }));

  const lead = str(b.leadId, 40) ? await db.lead.findUnique({ where: { id: str(b.leadId, 40) }, select: { picks: true } }) : null;
  const lp = (lead?.picks ?? {}) as Record<string, unknown>;
  const menuChoices = picksSummary(set, cleanPicks(set, lp));

  const terms: ContractTerms = {
    customerName, customerIin: str(b.customerIin, 20) || undefined, customerPhone,
    eventName: str(b.eventName, 80) || 'Банкет', eventDate, hallName: hall.name, guests,
    menuName: set.name, menuPricePerGuest: set.pricePerGuest, extras, total, paymentTerms,
    specialTerms: str(b.specialTerms, 800) || undefined,
    ...(menuChoices.length ? { menuChoices } : {}),
  };
  const body = buildContractBody(terms);
  const contentHash = sha(contractFingerprint(CONTRACT_VERSION, terms, body));

  const contract = await db.contract.create({
    data: { leadId: str(b.leadId, 40) || null, terms: terms as never, body: body as never, templateVersion: CONTRACT_VERSION, contentHash },
  });
  await logAdmin('Договор создан', contract.id, `${customerName}, ${eventDate}, ${total} ₸`);
  return NextResponse.json({ id: contract.id });
}
