/**
 * Response slimming.
 * SR API objects carry many fields that are noise to a language model (image
 * URLs in several sizes, statistics keys, empty strings). Removing them cuts
 * response size by roughly half. Set SR_FULL_RESPONSES=true to keep everything.
 */

const NOISE_KEYS = new Set([
  'copyright',
  'image',
  'imagetemplate',
  'imageurl',
  'imageurltemplate',
  'programimage',
  'programimagetemplate',
  'programimagewide',
  'programimagetemplatewide',
  'socialimage',
  'socialimagetemplate',
  'socialmediaplatforms',
  'photographer',
  'statkey',
  'xmltvid',
  'color',
  'programslug',
  'scheduleurl',
]);

export const FULL_RESPONSES = /^(1|true|yes)$/i.test(process.env.SR_FULL_RESPONSES ?? '');

/** Return a copy of `value` without noise keys and empty-string fields. */
export function compact<T>(value: T): T {
  if (Array.isArray(value)) return value.map(compact) as T;
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (NOISE_KEYS.has(key) || entry === '') continue;
      result[key] = compact(entry);
    }
    return result as T;
  }
  return value;
}
