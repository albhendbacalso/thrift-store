export const ORDER_STATUS_TEXT = {
  pending_payment: 'Waiting for payment',
  paid: 'Paid',
  cancelled: 'Cancelled',
  expired: 'Expired',
  review_required: 'Under review. The seller will contact you.',
};

export function formatOrderDate(value) {
  return new Date(value).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
}