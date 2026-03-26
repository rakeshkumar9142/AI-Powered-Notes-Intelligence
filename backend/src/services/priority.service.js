function daysSince(date) {
  if (!date) return null;
  const d = new Date(date);
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

function computePriorityScore({ tags = [], lastContacted = null }) {
  const tagSet = new Set((tags || []).map((t) => String(t).toLowerCase()));

  let score = 0;

  // Recency weighting.
  const d = daysSince(lastContacted);
  if (d === null) score += 60; // no interaction yet => prioritize
  else if (d <= 7) score += 55;
  else if (d <= 30) score += 40;
  else if (d <= 60) score += 20;
  else if (d <= 90) score += 5;
  else score -= 15;

  // Tag boosts.
  const boosts = [
    { tag: 'urgent', add: 35 },
    { tag: 'asap', add: 35 },
    { tag: 'client', add: 25 },
    { tag: 'meeting', add: 20 },
    { tag: 'invoice', add: 18 },
    { tag: 'contract', add: 18 },
    { tag: 'follow-up', add: 15 },
    { tag: 'security', add: 22 },
    { tag: 'support', add: 12 },
    { tag: 'onboarding', add: 10 },
    { tag: 'company', add: 10 },
  ];

  for (const { tag, add } of boosts) {
    if (tagSet.has(tag)) score += add;
  }

  // Normalize to a friendly band.
  if (score < 0) score = 0;
  if (score > 100) score = 100;

  return score;
}

module.exports = { computePriorityScore };

