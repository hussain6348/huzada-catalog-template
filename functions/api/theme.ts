// @ts-nocheck
import { createClient } from '@libsql/client/web';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import { storefrontSettings } from '../../src/db/schema';
import { requireAdmin, json } from '../_lib/guard';
import { ALLOWED_FONT_PRESET_IDS, getFontPreset, type FontPresetId } from '../../src/config/fontPresets';

function validateFontPresetId(rawPreset: unknown) {
  const candidate = typeof rawPreset === 'string' ? rawPreset.trim() : '';
  const validId = ALLOWED_FONT_PRESET_IDS.has(candidate as FontPresetId) ? candidate : 'editorial-luxe';
  return getFontPreset(validId);
}

function formatThemeFields(row: {
  id?: number;
  primaryColor?: string | null;
  bgColor?: string | null;
  textColor?: string | null;
  spiceColor?: string | null;
  fontPreset?: unknown;
}) {
  const preset = validateFontPresetId(row.fontPreset);
  return {
    id: row.id ?? 1,
    primaryColor: row.primaryColor || '#0ea5e9',
    bgColor: row.bgColor || '#0f172a',
    textColor: row.textColor || '#ffffff',
    spiceColor: row.spiceColor || '#ea580c',
    fontPreset: preset.id,
    displayFont: preset.displayFont,
    fontFamily: preset.bodyFont,
    googleFontsUrl: preset.googleFontsUrl,
  };
}

async function ensureStorefrontSettingsSchema(client: any) {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS storefront_settings (
      id INTEGER PRIMARY KEY,
      primary_color TEXT NOT NULL DEFAULT '#0ea5e9',
      bg_color TEXT NOT NULL DEFAULT '#0f172a',
      text_color TEXT NOT NULL DEFAULT '#ffffff',
      spice_color TEXT NOT NULL DEFAULT '#ea580c',
      font_preset TEXT NOT NULL DEFAULT 'editorial-luxe'
    )
  `);
  try {
    await client.execute("ALTER TABLE storefront_settings ADD COLUMN spice_color TEXT NOT NULL DEFAULT '#ea580c'");
  } catch {}
  try {
    await client.execute("ALTER TABLE storefront_settings ADD COLUMN font_preset TEXT NOT NULL DEFAULT 'editorial-luxe'");
  } catch {}
}

const jsonHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store, no-cache, max-age=0, must-revalidate',
};

export async function onRequestGet(context: any) {
  try {
    const env = context.env || {};
    if (!env.TURSO_DATABASE_URL || !env.TURSO_AUTH_TOKEN) {
      return new Response(JSON.stringify(formatThemeFields({})), {
        headers: jsonHeaders,
        status: 200,
      });
    }

    const client = createClient({
      url: env.TURSO_DATABASE_URL.trim(),
      authToken: env.TURSO_AUTH_TOKEN.trim(),
    });

    const db = drizzle(client);
    let result;
    try {
      result = await db.select().from(storefrontSettings).where(eq(storefrontSettings.id, 1));
    } catch {
      await ensureStorefrontSettingsSchema(client);
      result = await db.select().from(storefrontSettings).where(eq(storefrontSettings.id, 1));
    }

    // Separate, safe query for logo (NO SQL JOINS)
    let logo: string | null = null;
    try {
      let bizRes;
      try {
        bizRes = await client.execute({
          sql: 'SELECT data FROM business_info WHERE id = ?',
          args: ['default'],
        });
      } catch {
        await client.execute('CREATE TABLE IF NOT EXISTS business_info (id TEXT PRIMARY KEY, data TEXT)');
        bizRes = await client.execute({
          sql: 'SELECT data FROM business_info WHERE id = ?',
          args: ['default'],
        });
      }

      if (bizRes.rows && bizRes.rows.length > 0 && bizRes.rows[0]?.data) {
        try {
          const parsed = JSON.parse(bizRes.rows[0].data as string);
          logo = parsed?.logo || parsed?.imageSlots?.logo || null;
        } catch {
          logo = null;
        }
      }
    } catch {
      logo = null;
    }

    if (!logo) {
      try {
        let themeMediaRes;
        try {
          themeMediaRes = await client.execute({
            sql: 'SELECT image_url FROM theme_settings WHERE slot_id = ?',
            args: ['logo'],
          });
        } catch {
          await client.execute('CREATE TABLE IF NOT EXISTS theme_settings (slot_id TEXT PRIMARY KEY, image_url TEXT)');
          themeMediaRes = await client.execute({
            sql: 'SELECT image_url FROM theme_settings WHERE slot_id = ?',
            args: ['logo'],
          });
        }
        if (themeMediaRes.rows && themeMediaRes.rows.length > 0 && themeMediaRes.rows[0]?.image_url) {
          logo = themeMediaRes.rows[0].image_url as string;
        }
      } catch {
        logo = null;
      }
    }

    if (result && result.length > 0) {
      return new Response(JSON.stringify({
        ...formatThemeFields(result[0]),
        logo,
      }), {
        headers: jsonHeaders,
        status: 200,
      });
    }

    return new Response(JSON.stringify({
      ...formatThemeFields({}),
      logo,
    }), {
      headers: jsonHeaders,
      status: 200,
    });
  } catch (err: any) {
    console.error("GET Theme Error:", err);
    return new Response(JSON.stringify({
      ...formatThemeFields({}),
      logo: null,
      error: err.message
    }), {
      headers: jsonHeaders,
      status: 200,
    });
  }
}

export async function onRequestPost(context: any) {
  const denied = await requireAdmin(context.request, context.env);
  if (denied) return denied;

  try {
    const env = context.env || {};
    if (!env.TURSO_DATABASE_URL || !env.TURSO_AUTH_TOKEN) {
      return new Response(JSON.stringify({ error: 'Turso database credentials missing in environment' }), {
        headers: jsonHeaders,
        status: 503,
      });
    }

    const client = createClient({
      url: env.TURSO_DATABASE_URL.trim(),
      authToken: env.TURSO_AUTH_TOKEN.trim(),
    });

    const db = drizzle(client);

    const payload = await context.request.json();
    const primaryColor = payload.primaryColor || '#0ea5e9';
    const bgColor = payload.bgColor || '#0f172a';
    const textColor = payload.textColor || '#ffffff';
    const spiceColor = payload.spiceColor || '#ea580c';
    const fontPreset = validateFontPresetId(payload?.fontPreset).id;

    const insertOrUpdate = () =>
      db.insert(storefrontSettings)
        .values({ id: 1, primaryColor, bgColor, textColor, spiceColor, fontPreset })
        .onConflictDoUpdate({
          target: storefrontSettings.id,
          set: { primaryColor, bgColor, textColor, spiceColor, fontPreset }
        });

    try {
      await insertOrUpdate();
    } catch {
      await ensureStorefrontSettingsSchema(client);
      await insertOrUpdate();
    }

    return new Response(JSON.stringify({
      success: true,
      data: formatThemeFields({ id: 1, primaryColor, bgColor, textColor, spiceColor, fontPreset })
    }), {
      headers: jsonHeaders,
      status: 200,
    });
  } catch (err: any) {
    console.error("POST Theme Error:", err);
    return new Response(JSON.stringify({ error: err.message || 'Failed to save theme' }), {
      headers: jsonHeaders,
      status: 500,
    });
  }
}
