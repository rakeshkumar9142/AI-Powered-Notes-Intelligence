const { z } = require('zod');
const { analyzeContactNotes } = require('../services/ai.service');
const { autoTagsFromEmailAndNotes } = require('../services/tag.service');

const analyzeSchema = z.object({
  notes: z.string().max(12000).optional().default(''),
  email: z.string().email().optional().or(z.literal('')).default(''),
});

async function analyzeContact(req, res) {
  const data = analyzeSchema.parse(req.body);

  const autoTags = autoTagsFromEmailAndNotes({ email: data.email, notes: data.notes });
  const ai = await analyzeContactNotes({ notes: data.notes, email: data.email });

  const uniqueTags = Array.from(new Set([...(autoTags || []), ...(ai.suggestedTags || [])].map((t) => String(t).toLowerCase())))
    .filter(Boolean)
    .slice(0, 8);

  res.json({
    summary: ai.summary,
    suggestedTags: uniqueTags,
    priority: ai.priority,
  });
}

module.exports = { analyzeContact };

