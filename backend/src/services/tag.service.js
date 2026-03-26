function extractDomain(email = '') {
  const normalized = String(email).trim().toLowerCase();
  const at = normalized.lastIndexOf('@');
  if (at === -1) return '';
  return normalized.slice(at + 1);
}

function autoTagsFromEmailAndNotes({ email, notes }) {
  const tags = new Set();

  const domain = extractDomain(email);
  if (domain) {
    if (/(gmail|googlemail)\.com$/.test(domain)) tags.add('personal');
    if (/(outlook|hotmail|live)\.com$/.test(domain)) tags.add('personal');
    if (/(workmail|company)\./.test(domain)) tags.add('company');
    if (domain.endsWith('.gov')) tags.add('government');
    if (domain.endsWith('.edu')) tags.add('education');
    if (!['', 'gmail.com', 'googlemail.com'].includes(domain) && !tags.has('personal')) {
      tags.add('client');
    }
  }

  const text = String(notes || '').toLowerCase();
  const keywordMap = [
    { tag: 'urgent', re: /\burgent\b|\basap\b|\bimmediately\b/g },
    { tag: 'meeting', re: /\bmeeting\b|\bcall\b|\bcalendar\b/g },
    { tag: 'invoice', re: /\binvoice\b|\bbilling\b|\bpayment\b/g },
    { tag: 'contract', re: /\bcontract\b|\bagreement\b|\bnda\b/g },
    { tag: 'follow-up', re: /\bfollow[- ]?up\b|\bnext steps\b|\bchecking in\b/g },
    { tag: 'support', re: /\bsupport\b|\bissue\b|\bbroken\b|\bbug\b/g },
    { tag: 'security', re: /\bsecurity\b|\bbreach\b|\bvulnerability\b|\bpen[- ]?test\b/g },
    { tag: 'onboarding', re: /\bonboard(ing)?\b|\bsetup\b|\bimplementation\b/g },
    { tag: 'client', re: /\bclient\b|\bprospect\b|\bpotential\b/g },
  ];

  for (const { tag, re } of keywordMap) {
    if (re.test(text)) tags.add(tag);
  }

  return Array.from(tags).slice(0, 8);
}

module.exports = { autoTagsFromEmailAndNotes };

