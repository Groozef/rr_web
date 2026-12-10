import { db } from './db';
import { adminActor } from './admin';

/** Записывает действие в журнал админки. Сбой журнала не должен ломать само действие. */
export async function logAdmin(action: string, target?: string | null, detail?: string | null): Promise<void> {
  try {
    await db.adminLog.create({ data: { action: action.slice(0, 80), target: target?.slice(0, 80) ?? null, detail: detail?.slice(0, 300) ?? null, actor: (await adminActor())?.slice(0, 60) ?? null } });
  } catch (e) {
    console.error('[adminlog] failed', e);
  }
}
