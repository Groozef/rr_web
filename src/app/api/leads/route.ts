import { NextResponse } from 'next/server';
import { createLead, ValidationError } from '@/server/leads';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const res = await createLead(body);
    return NextResponse.json(res);
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: 'Не удалось сохранить заявку' }, { status: 500 });
  }
}
