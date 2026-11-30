const Product = require('../models/Product');
const productRepo = require('../repositories/product.repository');
const { parseQuery } = require('../utils/aiFilters');

const CANDIDATE_LIMIT = 20;
const RESULT_LIMIT = 5;
const PUBLIC_FIELDS = 'name description category size condition priceCentavos imageUrls status';

function buildQuery(filters) {
  const query = { status: 'available' }; // held and sold items never appear
  if (filters.category) query.category = filters.category;
  if (filters.size) query.size = filters.size;
  if (filters.minPriceCentavos != null || filters.maxPriceCentavos != null) {
    query.priceCentavos = {};
    if (filters.minPriceCentavos != null) query.priceCentavos.$gte = filters.minPriceCentavos;
    if (filters.maxPriceCentavos != null) query.priceCentavos.$lte = filters.maxPriceCentavos;
  }
  return query;
}

function toPublic(p) {
  return {
    _id: String(p._id),
    name: p.name,
    description: p.description,
    category: p.category,
    size: p.size,
    condition: p.condition,
    priceCentavos: p.priceCentavos,
    imageUrls: p.imageUrls,
    status: p.status,
  };
}

function scoreProduct(p, keywords) {
  const name = p.name.toLowerCase();
  const desc = (p.description || '').toLowerCase();
  let score = 0;
  for (const k of keywords) {
    if (name.includes(k)) score += 3;
    if (p.category.includes(k)) score += 2;
    if (desc.includes(k)) score += 1;
  }
  return score;
}

function keywordRank(candidates, keywords) {
  if (keywords.length > 0) {
    const scored = candidates
      .map((p) => ({ p, score: scoreProduct(p, keywords) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    if (scored.length > 0) {
      return scored.slice(0, RESULT_LIMIT).map((x) => ({ product: x.p, reason: 'Keyword match' }));
    }
  }
  // No keyword hits: fall back to the filter matches themselves
  return candidates.slice(0, RESULT_LIMIT).map((p) => ({ product: p, reason: 'Matches your filters' }));
}

async function discover(queryText) {
  const filters = parseQuery(queryText);

  await productRepo.releaseExpiredHolds(); // free expired holds before searching

  const candidates = await Product.find(buildQuery(filters))
    .select(PUBLIC_FIELDS)
    .sort({ createdAt: -1 })
    .limit(CANDIDATE_LIMIT)
    .lean();

  const ranked = keywordRank(candidates, filters.keywords);

  return {
    filters,
    mode: 'keyword',
    results: ranked.map(({ product, reason }) => ({ product: toPublic(product), reason })),
  };
}

module.exports = { discover };