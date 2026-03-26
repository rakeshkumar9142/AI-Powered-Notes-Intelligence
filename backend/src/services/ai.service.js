const OpenAI = require('openai');
const { env } = require('../config/env');

function requireOpenAI() {
  if (!env.OPENAI_API_KEY) {
    const err = new Error('OPENAI_API_KEY is not configured');
    err.code = 'OPENAI_MISSING';
    throw err;
  }
}

async function analyzeContactNotes({ notes = '', email = '' }) {
  requireOpenAI();

  const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });

  const promptNotes = String(notes || '').trim();
  const promptEmail = String(email || '').trim();

  const system = `You are an assistant that extracts actionable intelligence from CRM notes.
Return ONLY valid JSON with the following shape:
{
  "summary": string, 
  "suggestedTags": string[], 
  "priority": "high" | "medium" | "low"
}
Constraints:
- suggestedTags must be 3 to 6 tags, lowercase, no duplicates
- summary must be 1-2 sentences
- priority must match the notes' urgency`;

  const user = `Notes:
${promptNotes || '(empty)'}

Email:
${promptEmail || '(unknown)'}
`;

  const completion = await client.chat.completions.create({
    model: env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.2,
  });

  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error('AI returned empty response');

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    throw new Error('AI returned invalid JSON');
  }

  const suggestedTags = Array.isArray(parsed.suggestedTags) ? parsed.suggestedTags : [];
  const priority = ['high', 'medium', 'low'].includes(parsed.priority) ? parsed.priority : 'medium';

  return {
    summary: typeof parsed.summary === 'string' ? parsed.summary : '',
    suggestedTags: suggestedTags.slice(0, 8).map((t) => String(t).toLowerCase()),
    priority,
  };
}

module.exports = { analyzeContactNotes };

