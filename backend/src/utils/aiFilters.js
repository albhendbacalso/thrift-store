const CATEGORY_WORDS = {
  tops: ['top', 'tops', 'shirt', 'blouse', 'tee', 'sweater', 'knit'],
  bottoms: ['bottom', 'bottoms', 'pants', 'jeans', 'skirt', 'shorts'],
  outerwear: ['jacket', 'coat', 'outerwear', 'trench'],
  dresses: ['dress', 'dresses'],
  accessories: ['belt', 'accessory', 'accessories', 'bag', 'scarf'],
  shoes: ['shoe', 'shoes', 'sneaker', 'sneakers', 'boots', 'heels', 'sandals', 'loafers'],
};

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'something', 'want', 'need', 'find', 'me',
  'looking', 'under', 'below', 'over', 'above', 'less', 'than', 'more',
  'budget', 'size', 'max', 'maximum', 'least', 'about', 'please', 'show',
]);

function parseQuery(raw) {
  const text = String(raw || '').toLowerCase().trim();
  const filters = {
    category: null,
    minPriceCentavos: null,
    maxPriceCentavos: null,
    size: null,
    keywords: [],
  };

  // "under 500", "below ₱500", "up to 500", "max 500", "budget 500"
  const maxMatch = text.match(/(?:under|below|up to|max(?:imum)?|budget|less than)\s*(?:₱|php|p)?\s*(\d+(?:\.\d{1,2})?)/);
  if (maxMatch) filters.maxPriceCentavos = Math.round(parseFloat(maxMatch[1]) * 100);

  // "over 300", "above 300", "at least 300"
  const minMatch = text.match(/(?:over|above|at least|more than)\s*(?:₱|php|p)?\s*(\d+(?:\.\d{1,2})?)/);
  if (minMatch) filters.minPriceCentavos = Math.round(parseFloat(minMatch[1]) * 100);

  // "size m", "size xl", or a standalone xs / xl / xxl
  const sizeMatch = text.match(/\bsize\s*(xs|s|m|l|xl|xxl)\b/) || text.match(/\b(xs|xl|xxl)\b/);
  if (sizeMatch) filters.size = sizeMatch[1].toUpperCase();

  // Category from the first matching word
  for (const [category, words] of Object.entries(CATEGORY_WORDS)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`).test(text))) {
      filters.category = category;
      break;
    }
  }

  // Remaining words of 3+ letters become search keywords
  filters.keywords = (text.match(/[a-z]+/g) || [])
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

  return filters;
}

module.exports = { parseQuery };