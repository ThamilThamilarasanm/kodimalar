/** Indian grouping, written by hand because some phones lack the Indian number format. */
export function formatPrice(rupees: number): string {
  const digits = String(rupees);
  const last = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return `₹${rest ? `${rest},` : ''}${last}`;
}
