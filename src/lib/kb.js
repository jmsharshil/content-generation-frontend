/**
 * Normalizes /api/knowledge-base/ responses across array, paginated, wrapped, or flat shapes.
 */
export function normalizeKnowledgeBase(raw) {
  if (!raw) return {};
  if (Array.isArray(raw)) return raw[0] || {};
  if (Array.isArray(raw.results)) return raw.results[0] || {};
  if (raw.data && typeof raw.data === 'object') return raw.data;
  return raw;
}

/**
 * Calculates brand profile completion percentage based on core knowledge-base fields.
 */
export function getBrandCompletion(kb = {}, assets = []) {
  const checks = [
    Boolean(kb.topics?.trim()),
    Boolean(kb.website_url?.trim()),
    Boolean(kb.company_description?.trim()),
    Boolean(kb.target_audience?.trim()),
    Boolean(kb.tone_of_voice?.trim()),
    Boolean(kb.brand_guidelines?.trim()),
    assets.some((a) => a.asset_type === 'LOGO' || a.explicit_type === 'LOGO'),
  ];
  const completed = checks.filter(Boolean).length;
  return {
    completed,
    total: checks.length,
    percent: Math.round((completed / checks.length) * 100),
  };
}
