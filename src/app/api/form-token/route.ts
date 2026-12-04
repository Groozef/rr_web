import { NextResponse } from 'next/server';
import { guard, issueFormToken, MIN_FILL_MS, turnstileEnabled } from '@/server/antispam';

export const dynamic = 'force-dynamic';

// Токен формы: выдаётся при открытии формы, принимается сервером не раньше чем через MIN_FILL_MS
export async function GET(req: Request) {
  const blocked = await guard(req, { name: 'ftoken', limit: 60, windowSec: 3600, origin: false });
  if (blocked) return blocked;
  return NextResponse.json({ token: issueFormToken(), minFillMs: MIN_FILL_MS, turnstile: turnstileEnabled() });
}
