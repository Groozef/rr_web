import { db } from './db';
import { mergeSettings, type SiteSettings } from '@/lib/site';

/** Настройки сайта: умолчания из кода + то, что менеджер сохранил в админке. */
export async function getSite(): Promise<SiteSettings> {
  try {
    return mergeSettings(await db.siteSetting.findMany());
  } catch {
    return mergeSettings([]); // таблицы ещё нет (миграция не применена): сайт работает на умолчаниях
  }
}
