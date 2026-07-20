// api/incoming.js
// Receives "Incoming Message Webhook" events from KwikEngage
// URL to paste in KwikEngage: https://<your-vercel-domain>/api/incoming

// ---- CONFIG ----
// Set this in Vercel: Project Settings -> Environment Variables -> ANTHROPIC_API_KEY
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const CLAUDE_MODEL = 'claude-sonnet-4-6'; // update if your account uses a different model string

// Categories to classify incoming messages into. Adjust freely to match
// your support workflow.
const CATEGORIES = [
  'Order tracking',
  'Refund/Return',
  'Product question',
  'Complaint',
  'General inquiry',
  'Spam/Irrelevant',
];

/**
 * Sends message text to Claude and asks it to classify into one of CATEGORIES.
 * Returns { category, reasoning } or null on failure.
 */
async function classifyWithClaude(messageText) {
  if (!messageText || !ANTHROPIC_API_KEY) return null;

  const systemPrompt = `You are a message classifier for a customer support team.
Classify the customer's WhatsApp message into exactly one of these categories:
${CATEGORIES.map((c) => `- ${c}`).join('\n')}

Respond ONLY with valid JSON, no other text, no markdown fences, in this exact format:
{"category": "<one of the categories above>", "reasoning": "<one short sentence>"}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 200,
      system: systemPrompt,
      messages: [{ role: 'user', content: messageText }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Claude API error:', response.status, errText);
    return null;
  }

  const data = await response.json();
  const textBlock = data.content?.find((b) => b.type === 'text');
  if (!textBlock) return null;

  try {
    const cleaned = textBlock.text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse Claude classification response:', textBlock.text);
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const payload = req.body;

    // Log the raw payload so you can see the exact schema KwikEngage sends.
    // Once confirmed with the KwikEngage team, adjust the field names below.
    console.log('Incoming KwikEngage message payload:', JSON.stringify(payload));

    // ---- PLACEHOLDER FIELD NAMES ----
    // Update these once you've seen a real payload in your logs.
    const messageText =
      payload.message?.text ||
      payload.text ||
      payload.body ||
      payload.message ||
      null;

    const customerId =
      payload.from || payload.customer?.id || payload.sender || null;

    if (!messageText) {
      console.warn('No message text found in payload — check field names above.');
      // Still respond 200 so KwikEngage doesn't disable the webhook.
      return res.status(200).json({ status: 'received_no_text' });
    }

    // Classify with Claude
    const classification = await classifyWithClaude(messageText);

    if (classification) {
      console.log('Classification result:', classification, 'for customer:', customerId);
      // TODO: store { customerId, messageText, classification } in your DB
    } else {
      console.warn('Classification failed or ANTHROPIC_API_KEY not set.');
    }

    // IMPORTANT: Always respond 200 quickly, or KwikEngage will retry
    // and disable the webhook after 5 consecutive failures.
    return res.status(200).json({ status: 'received', classification });
  } catch (err) {
    console.error('Error handling incoming webhook:', err);
    // Still return 200 if you don't want KwikEngage disabling the webhook
    // over a transient processing error. Change to 500 if you want retries.
    return res.status(200).json({ status: 'received_with_error' });
  }
}
