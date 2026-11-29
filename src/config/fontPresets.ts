export type FontPresetId =
  | 'editorial-luxe'
  | 'modern-saas'
  | 'clean-geometric'
  | 'bold-studio'
  | 'warm-artisan'
  | 'classic-serif'
  | 'sleek-tech'
  | 'friendly-modern';

export interface FontPreset {
  id: FontPresetId;
  label: string;
  category: string;
  displayFont: string;
  bodyFont: string;
  googleFontsUrl: string;
}

export const DEFAULT_FONT_PRESET_ID: FontPresetId = 'editorial-luxe';

export const FONT_PRESETS: readonly FontPreset[] = [
  {
    id: 'editorial-luxe',
    label: 'Editorial Luxe',
    category: 'Luxury & Clinic',
    displayFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl: '',
  },
  {
    id: 'modern-saas',
    label: 'Modern Tech',
    category: 'Clean & Futuristic',
    displayFont: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap',
  },
  {
    id: 'clean-geometric',
    label: 'Clean Geometric',
    category: 'Minimal & Sharp',
    displayFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl: '',
  },
  {
    id: 'bold-studio',
    label: 'Bold Studio',
    category: 'Creative & Modern',
    displayFont: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@500;600;700&display=swap',
  },
  {
    id: 'warm-artisan',
    label: 'Warm Artisan',
    category: 'Boutique & Wellness',
    displayFont: "'Fraunces', Georgia, serif",
    bodyFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap',
  },
  {
    id: 'classic-serif',
    label: 'Classic Editorial',
    category: 'Timeless & Refined',
    displayFont: "'Playfair Display', Georgia, serif",
    bodyFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400&display=swap',
  },
  {
    id: 'sleek-tech',
    label: 'Sleek AI',
    category: 'Futuristic SaaS',
    displayFont: "'Sora', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap',
  },
  {
    id: 'friendly-modern',
    label: 'Friendly Retail',
    category: 'Approachable & Crisp',
    displayFont: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Poppins:wght@500;600;700&display=swap',
  },
] as const;

export const ALLOWED_FONT_PRESET_IDS: ReadonlySet<FontPresetId> = new Set(
  FONT_PRESETS.map((preset) => preset.id),
);

const FONT_PRESET_MAP: ReadonlyMap<FontPresetId, FontPreset> = new Map(
  FONT_PRESETS.map((preset) => [preset.id, preset]),
);

/**
 * Resolves a font preset by id, falling back to 'editorial-luxe' when missing or invalid.
 */
export function getFontPreset(id?: unknown): FontPreset {
  if (typeof id === 'string') {
    const trimmed = id.trim() as FontPresetId;
    if (ALLOWED_FONT_PRESET_IDS.has(trimmed)) {
      return FONT_PRESET_MAP.get(trimmed) || FONT_PRESETS[0];
    }
  }
  return FONT_PRESETS[0];
}
