/**
 * Google Таблица «Операционка»: задачи сотрудников и дедлайны.
 * Лист «Задачи», строка 1 — заголовки: id | Задача | Исполнитель | Срок | Статус | Заметка | Заявка
 *   Исполнитель — имя из раздела «Команда» в админке. Срок: 2026-12-07 17:00 (время Казахстана).
 *   Статус: open или done. Колонку id не трогайте: её заполняет система.
 *
 * Установка: Расширения → Apps Script → вставить код → Свойства проекта (Script properties):
 *   SITE_URL = https://ваш-сайт   SHEETS_TOKEN = тот же секрет, что в Vercel (длиннее 16 символов)
 * Затем запустить syncFromSite один раз и добавить триггеры: syncFromSite — по времени (раз в 5 минут),
 * pushToSite — «при изменении таблицы» (или по времени).
 */
const SHEET = 'Задачи';
const HEAD = ['id', 'Задача', 'Исполнитель', 'Срок', 'Статус', 'Заметка', 'Заявка'];

function cfg_() {
  const p = PropertiesService.getScriptProperties();
  return { url: p.getProperty('SITE_URL'), token: p.getProperty('SHEETS_TOKEN') };
}
function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

/** Сайт → таблица: перезаписывает лист актуальными задачами. */
function syncFromSite() {
  const c = cfg_();
  const res = UrlFetchApp.fetch(c.url + '/api/sheets/tasks', { headers: { Authorization: 'Bearer ' + c.token }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Сайт ответил ' + res.getResponseCode());
  const rows = JSON.parse(res.getContentText()).rows;
  const sh = sheet_();
  sh.clearContents();
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  if (rows.length) sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows.map(r => [r.id, r.title, r.assignee, r.due, r.status, r.note, r.leadId]));
}

/** Таблица → сайт: новые и изменённые строки уходят в систему. */
function pushToSite() {
  const c = cfg_();
  const values = sheet_().getDataRange().getValues().slice(1).filter(r => String(r[1]).trim());
  const rows = values.map(r => ({ id: String(r[0] || ''), title: String(r[1]), assignee: String(r[2] || ''), due: r[3] instanceof Date ? Utilities.formatDate(r[3], 'Asia/Almaty', 'yyyy-MM-dd HH:mm') : String(r[3] || ''), status: String(r[4] || 'open'), note: String(r[5] || '') }));
  const res = UrlFetchApp.fetch(c.url + '/api/sheets/tasks', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + c.token }, payload: JSON.stringify({ rows }), muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Сайт ответил ' + res.getResponseCode());
  syncFromSite(); // подтянуть выданные id
}
