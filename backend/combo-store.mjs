import {parseComboImage, validComboDate, comboEndDate} from './combos.mjs';

let imageTable;
export async function ensureComboImages(env) {
  if (!imageTable) imageTable = env.DB.prepare('CREATE TABLE IF NOT EXISTS combo_images (id TEXT PRIMARY KEY, mime TEXT NOT NULL, base64 TEXT NOT NULL)').run().catch(e => { imageTable = null; throw e; });
  await imageTable;
}

export async function saveCombo(req, env, id, helpers) {
  const {fail, clean, randomHex, ensureCatalogSchema, loadCatalog, catalogView} = helpers;
  if (!req.headers.get('Content-Type')?.includes('application/json')) fail(415, 'Formato inválido.');
  if (Number(req.headers.get('Content-Length') || 0) > 1250000) fail(413, 'A imagem é muito grande.');
  let input;
  try {
    const raw = await req.text();
    if (raw.length > 1250000) fail(413, 'A imagem é muito grande.');
    input = JSON.parse(raw);
  } catch (e) { if (e.status) throw e; fail(400, 'Dados inválidos.'); }
  if (!input || typeof input !== 'object') fail(400, 'Dados inválidos.');
  const name = clean(input.name, 180, true), description = clean(input.description, 500);
  if (!Number.isSafeInteger(input.cents) || input.cents < 1 || input.cents > 10000000) fail(400, 'Informe um preço válido.');
  const period = input.period || 'day', availableUntil = comboEndDate(input.availableOn, period);
  if (!availableUntil) fail(400, 'Escolha uma data e um período válidos.');
  const image = input.image ? parseComboImage(input.image) : null;
  if (input.image && !image) fail(400, 'Envie uma imagem JPG, PNG ou WebP de até 850 KB.');
  await ensureCatalogSchema(env);
  await ensureComboImages(env);
  if (id) {
    const current = (await loadCatalog(env, true)).get(id);
    if (!current || current.category !== 'combos') fail(404, 'Combo não encontrado.');
  } else {
    id = 'custom-combo-' + randomHex(8);
    if (!image) fail(400, 'Envie a arte do combo.');
  }
  const product = {name, label:name, description, category:'combos', cents:input.cents, availableOn:input.availableOn, availableUntil, period};
  const active = input.active !== false;
  const statements = [env.DB.prepare('INSERT INTO catalog_products(id,product_json,active,custom,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(id) DO UPDATE SET product_json=excluded.product_json,active=excluded.active,updated_at=excluded.updated_at').bind(id, JSON.stringify(product), active ? 1 : 0, new Date().toISOString())];
  if (image) statements.push(env.DB.prepare('INSERT INTO combo_images(id,mime,base64) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET mime=excluded.mime,base64=excluded.base64').bind(id, image.mime, image.base64));
  await env.DB.batch(statements);
  return catalogView(id, {...product, active, custom:true});
}

export async function comboImageResponse(env, id, responseHeaders, fail) {
  await ensureComboImages(env);
  const row = await env.DB.prepare('SELECT mime,base64 FROM combo_images WHERE id=?').bind(id).first();
  if (!row) fail(404, 'Arte não encontrada.');
  const bytes = Uint8Array.from(atob(row.base64), c => c.charCodeAt(0));
  responseHeaders.set('Content-Type', row.mime);
  return new Response(bytes, {headers:responseHeaders});
}
