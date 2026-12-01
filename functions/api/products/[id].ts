import { createClient } from '@libsql/client/web';
import { requireAdmin, json } from '../../_lib/guard';
import { deleteR2UrlsIfUnreferenced, parseImageList } from '../../_lib/r2';

export async function onRequestPut(context: any) {
  const { request, env } = context;
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  try {
    const tursoUrl = env?.TURSO_DATABASE_URL;
    const tursoToken = env?.TURSO_AUTH_TOKEN;

    if (!tursoUrl || !tursoToken || typeof tursoUrl !== 'string' || typeof tursoToken !== 'string' || !tursoUrl.trim() || !tursoToken.trim()) {
      return json({ success: false, error: 'Database pending configuration' }, 400);
    }

    const id = context.params?.id;
    if (!id || typeof id !== 'string') {
      return json({ success: false, error: 'Missing product id' }, 400);
    }

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return json({ success: false, error: 'Malformed JSON payload' }, 400);
    }

    const name = String(body.name || '').trim();
    const price = Math.max(0, Number(parseFloat(body.price)) || 0);
    const currency = typeof body.currency === 'string' && body.currency.trim() ? body.currency.trim().toUpperCase().substring(0, 16) : null;
    const currencySymbol = typeof body.currencySymbol === 'string' && body.currencySymbol.trim()
      ? body.currencySymbol.trim().substring(0, 16)
      : (typeof body.currency_symbol === 'string' && body.currency_symbol.trim() ? body.currency_symbol.trim().substring(0, 16) : null);
    const description = String(body.description || '').trim();
    const category = String(body.category || 'General').trim();
    const stock = Math.max(0, Number(parseInt(body.stock, 10)) || 0);
    const badge = body.badge ? String(body.badge).trim() : null;
    const imagesArray = Array.isArray(body.images) ? body.images.map(String).filter(Boolean).slice(0, 5) : [];
    const imagePath = String(imagesArray[0] || body.image_path || body.image || '').trim();

    const client = createClient({ url: tursoUrl.trim(), authToken: tursoToken.trim() });
    const nextUrls = new Set(imagesArray.length > 0 ? imagesArray : imagePath ? [imagePath] : []);

    let oldUrls: string[] = [];
    try {
      const result = await client.execute({
        sql: 'SELECT image_path, image, images FROM products WHERE id = ?',
        args: [id],
      });
      if (result.rows.length > 0) {
        const row = result.rows[0] as any;
        oldUrls = [row.image_path, row.image, ...parseImageList(row.images)]
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter(Boolean);
      }
    } catch (lookupError) {
      console.warn('Non-fatal product media lookup notice:', lookupError);
    }

    const updateProduct = () => client.execute({
      sql: `UPDATE products SET 
              name = ?, 
              price = ?, 
              currency = ?,
              currency_symbol = ?,
              description = ?, 
              image = ?, 
              image_path = ?, 
              images = ?, 
              category = ?, 
              stock = ?, 
              badge = ? 
            WHERE id = ?`,
      args: [
        name,
        price,
        currency,
        currencySymbol,
        description,
        imagePath,
        imagePath,
        JSON.stringify(imagesArray.length > 0 ? imagesArray : (imagePath ? [imagePath] : [])),
        category,
        stock,
        badge,
        id,
      ],
    });

    try {
      await updateProduct();
    } catch (err: any) {
      const msg = String(err?.message || err || '').toLowerCase();
      if (msg.includes('no such column') || msg.includes('has no column')) {
        const addCol = async (sql: string) => {
          try {
            await client.execute(sql);
          } catch (colErr: any) {
            const colMsg = String(colErr?.message || colErr || '').toLowerCase();
            if (!colMsg.includes('duplicate column') && !colMsg.includes('already exists')) {
              throw colErr;
            }
          }
        };
        await addCol('ALTER TABLE products ADD COLUMN currency TEXT DEFAULT NULL;');
        await addCol('ALTER TABLE products ADD COLUMN currency_symbol TEXT DEFAULT NULL;');
        await updateProduct();
      } else {
        throw err;
      }
    }

    const removedUrls = oldUrls.filter((u) => !nextUrls.has(u));
    if (removedUrls.length > 0) {
      await deleteR2UrlsIfUnreferenced(env, removedUrls);
    }

    return json({ success: true, id });
  } catch (error: any) {
    console.error("Product update error:", error);
    return json({ error: error?.message || 'Server error updating product' }, 500);
  }
}

export async function onRequestDelete(context: any) {
  const { request, env } = context;
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  try {
    const tursoUrl = env?.TURSO_DATABASE_URL;
    const tursoToken = env?.TURSO_AUTH_TOKEN;

    if (!tursoUrl || !tursoToken || typeof tursoUrl !== 'string' || typeof tursoToken !== 'string' || !tursoUrl.trim() || !tursoToken.trim()) {
      return json({ success: false, error: 'Database pending configuration' }, 400);
    }

    const id = context.params?.id;
    if (!id || typeof id !== 'string') {
      return json({ success: false, error: 'Missing product id' }, 400);
    }

    const client = createClient({ url: tursoUrl.trim(), authToken: tursoToken.trim() });

    let oldUrls: string[] = [];
    try {
      const result = await client.execute({
        sql: 'SELECT image_path, image, images FROM products WHERE id = ?',
        args: [id],
      });
      if (result.rows.length > 0) {
        const row = result.rows[0] as any;
        oldUrls = [row.image_path, row.image, ...parseImageList(row.images)]
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter(Boolean);
      }
    } catch (lookupError) {
      console.warn('Non-fatal product media lookup notice:', lookupError);
    }

    await client.execute({
      sql: 'DELETE FROM products WHERE id = ?',
      args: [id],
    });

    if (oldUrls.length > 0) {
      await deleteR2UrlsIfUnreferenced(env, oldUrls);
    }

    return json({ success: true, id });
  } catch (error: any) {
    console.error("Product delete error:", error);
    return json({ error: error?.message || 'Server error deleting product' }, 500);
  }
}
