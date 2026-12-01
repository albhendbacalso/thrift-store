const { parseQuery } = require('../src/utils/aiFilters');


describe('AI query parser', () => {
  test('"tops under 500" sets category and a max price in centavos', () => {
    const filters = parseQuery('tops under 500');

    expect(filters.category).toBe('tops');
    expect(filters.maxPriceCentavos).toBe(50000);
  });

  test('"shoes" maps to the shoes category', () => {
    const filters = parseQuery('something for sneakers');

    expect(filters.category).toBe('shoes');
  });

  test('a query with no filter words returns no category', () => {
    const filters = parseQuery('something cozy for a cold day');

    expect(filters.category).toBeFalsy();
  });
});