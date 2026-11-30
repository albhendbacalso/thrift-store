const formatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

export function formatPeso(centavos) {
  return formatter.format(centavos / 100);
}