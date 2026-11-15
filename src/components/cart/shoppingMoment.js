const TIME_ZONE = 'Africa/Kigali';

const MOMENT_PROFILES = {
  morning: {
    title: 'Breakfast run',
    windowLabel: '8–11 AM',
    description: 'Coffee, milk, and quick bites for the start of the day.',
    rules: [
      { pattern: /\b(bread|bakery|loaf|croissant|pastry)\b/i, weight: 14 },
      { pattern: /\b(milk|yogurt|yoghurt)\b/i, categoryPattern: /\bdrinks\b/i, weight: 18 },
      { pattern: /\b(tea|coffee|cocoa|cereal|porridge|oats)\b/i, weight: 18 },
      { pattern: /\b(biscuit|biscuits|cookie|cookies)\b/i, weight: 7 },
      { pattern: /\b(juice|drink|drinks)\b/i, weight: 5 }
    ]
  },
  stockup: {
    title: 'Monthly stock-up',
    windowLabel: 'Start or end of month',
    description: 'Restock staples and larger packs for the weeks ahead.',
    rules: [
      { pattern: /\b(rice|cooking oil|vegetable oil|beans|lentils|flour|sugar|salt|pasta)\b/i, categoryPattern: /\b(cereals|staples|pantry)\b/i, weight: 16 },
      { pattern: /\b(soap|detergent|toilet paper|cleaning)\b/i, categoryPattern: /\b(personal|hygiene|baby)\b/i, weight: 14 },
      { pattern: /\b(family|bulk|saver|value|\d+\s?kg|large)\b/i, categoryPattern: /\b(cereals|staples|pantry)\b/i, weight: 10 },
      { pattern: /\b(bottle|pack|jar)\b/i, weight: 3 }
    ]
  },
  topup: {
    title: 'Midday top-up',
    windowLabel: '11 AM–5 PM',
    description: 'Quick refills for the essentials that ran out sooner than expected.',
    rules: [
      { pattern: /\b(rice|cooking oil|vegetable oil|beans|lentils|flour|sugar|salt|pasta)\b/i, categoryPattern: /\b(cereals|staples|pantry)\b/i, weight: 16 },
      { pattern: /\b(soap|detergent|toilet paper|cleaning)\b/i, categoryPattern: /\b(personal|hygiene|baby)\b/i, weight: 13 },
      { pattern: /\b(milk)\b/i, categoryPattern: /\bdrinks\b/i, weight: 9 },
      { pattern: /\b(water|juice|bread|coffee|tea)\b/i, weight: 9 },
      { pattern: /\b(bottle|pack|jar)\b/i, weight: 4 }
    ]
  },
  evening: {
    title: 'Evening picks',
    windowLabel: '5–10 PM',
    description: 'Drinks and snacks for tonight, plus a few ideas for tomorrow.',
    rules: [
      { pattern: /\b(drink|drinks|juice|water|soda|cola)\b/i, weight: 10 },
      { pattern: /\b(snack|snacks|biscuit|biscuits|cookie|cookies|crisps|chips)\b/i, weight: 9 }
    ]
  },
  everyday: {
    title: 'Everyday picks',
    windowLabel: 'Kigali local time',
    description: 'A few ideas from the products currently listed in the shop.',
    rules: []
  }
};

function getLocalDateParts(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23'
  }).formatToParts(date);

  return Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
}

export function getShoppingMoment(date = new Date()) {
  const { year, month, day, hour } = getLocalDateParts(date);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  if (day <= 5 || day > daysInMonth - 5) {
    return {
      key: 'stockup',
      title: MOMENT_PROFILES.stockup.title,
      windowLabel: day <= 5 ? 'Start of the month' : 'Month end',
      description: MOMENT_PROFILES.stockup.description
    };
  }

  if (hour >= 8 && hour < 11) {
    return { key: 'morning', ...MOMENT_PROFILES.morning };
  }

  if (hour >= 11 && hour < 17) {
    return { key: 'topup', ...MOMENT_PROFILES.topup };
  }

  if (hour >= 17 && hour < 22) {
    return { key: 'evening', ...MOMENT_PROFILES.evening };
  }

  return { key: 'everyday', ...MOMENT_PROFILES.everyday };
}

export function getShoppingMomentForKey(key) {
  const profile = MOMENT_PROFILES[key] || MOMENT_PROFILES.everyday;
  return { key: MOMENT_PROFILES[key] ? key : 'everyday', ...profile };
}

export function getTimeBasedPicks(products, momentKey, limit = 3) {
  const profile = MOMENT_PROFILES[momentKey] || MOMENT_PROFILES.everyday;
  const ranked = products
    .map((product, index) => {
      const searchable = `${product.name || ''} ${product.company || ''} ${product.category || ''}`;
      const score = profile.rules.reduce(
        (total, rule) => total + (
          rule.pattern.test(searchable)
          && (!rule.categoryPattern || rule.categoryPattern.test(product.category || ''))
            ? rule.weight
            : 0
        ),
        0
      );
      return { product, index, score };
    })
    .filter(({ product }) => product.imageUrl && Number(product.price) > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const picks = [];
  const pickedIds = new Set();
  const pickedBrands = new Set();

  ranked.filter(({ score }) => score > 0).forEach(({ product }) => {
    const brand = String(product.company || product.name || '').toLowerCase();
    if (picks.length >= limit || pickedBrands.has(brand)) return;
    picks.push(product);
    pickedIds.add(product.id);
    pickedBrands.add(brand);
  });

  ranked.forEach(({ product }) => {
    if (picks.length >= limit || pickedIds.has(product.id)) return;
    picks.push(product);
    pickedIds.add(product.id);
  });

  return picks;
}

export function getMomentInventoryNote(products, momentKey) {
  const catalog = products.map((product) => `${product.name || ''} ${product.category || ''}`).join(' ').toLowerCase();

  if (momentKey === 'morning' && !/\b(bread|bakery|loaf)\b/i.test(catalog)) {
    return 'Bread is not in the current online catalog, so these picks focus on available breakfast-friendly products.';
  }

  if (momentKey === 'stockup' || momentKey === 'topup') {
    const missingStaples = [
      { label: 'rice', pattern: /\brice\b/i },
      { label: 'cooking oil', pattern: /\b(cooking|vegetable)?\s?oil\b/i }
    ]
      .filter(({ pattern }) => !pattern.test(catalog))
      .map(({ label }) => label);

    if (missingStaples.length > 0) {
      const missing = missingStaples.length === 2
        ? 'Rice and cooking oil are'
        : `${missingStaples[0]} is`;
      const alternative = momentKey === 'stockup'
        ? 'larger packs from the products currently listed'
        : 'everyday refill picks from the products currently listed';
      return `${missing} not in the current online catalog yet, so we’re showing ${alternative}.`;
    }
  }

  return '';
}

export function formatKigaliTime(date = new Date()) {
  return new Intl.DateTimeFormat('en-RW', {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}
