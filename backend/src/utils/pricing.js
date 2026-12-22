// Pricing helpers shared by requests, bookings, agreements and the dashboards.

export const formatNaira = (amount) =>
  amount === null || amount === undefined ? null : `₦${Number(amount).toLocaleString('en-NG')}`;

/**
 * Works out what a customer is being offered for a service.
 * Returns { pricingType, tier, amount, duration } — `amount` is null when the
 * price still has to be agreed (negotiable services without a quote).
 */
export function resolvePrice(service, { selectedCategory = null, quotedPrice = null, estimatedDuration = null } = {}) {
  const pricing = service?.pricing || {};
  const type = pricing.type || 'negotiate';

  if (type === 'fixed') {
    return {
      pricingType: 'fixed',
      tier: null,
      amount: quotedPrice ?? pricing.basePrice ?? null,
      duration: estimatedDuration || pricing.baseDuration || service.duration || null,
    };
  }

  if (type === 'categorized') {
    const tier = (pricing.categories || []).find((c) => c.name === selectedCategory) || null;
    return {
      pricingType: 'categorized',
      tier: tier?.name || selectedCategory || null,
      amount: quotedPrice ?? tier?.price ?? null,
      duration: estimatedDuration || tier?.duration || null,
    };
  }

  return {
    pricingType: 'negotiate',
    tier: null,
    amount: quotedPrice ?? null,
    duration: estimatedDuration || null,
  };
}

/** Short human label used on cards: "₦45,000", "From ₦20,000", "Quote on request". */
export function displayPrice(service) {
  const pricing = service?.pricing || {};
  if (pricing.type === 'fixed' && pricing.basePrice) return formatNaira(pricing.basePrice);
  if (pricing.type === 'categorized' && pricing.categories?.length) {
    return `From ${formatNaira(Math.min(...pricing.categories.map((c) => c.price)))}`;
  }
  return 'Quote on request';
}
