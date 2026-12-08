import { NextResponse } from 'next/server';
import { isAdmin } from '@/server/admin';
import { contractPdf } from '@/server/contract-file';

export const dynamic = 'force-dynamic';

// Менеджер скачивает PDF договора (подпись, время, IP, контрольная сумма).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { id } = await params;
  const f = await contractPdf(id);
  if (!f) return NextResponse.json({ error: 'Договор не найден' }, { status: 404 });
  return new Response(Buffer.from(f.bytes), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${f.filename}"`, 'Cache-Control': 'no-store' } });
}
