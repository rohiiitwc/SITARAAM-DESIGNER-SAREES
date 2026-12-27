import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

router.post('/', async (req, res) => {
  const { message, history = [] } = req.body ?? {};
  const userMessage = String(message || '').trim();
  if (!userMessage) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }

  const apiKey = process.env.CHATBOT_API_KEY || process.env.GEMINI_API_KEY;

  // Fetch live saree catalog summary so the concierge gives accurate answers
  const products = db
    .prepare('SELECT name, price, fabric, color, occasion, stock FROM products ORDER BY popularity DESC LIMIT 12')
    .all() as Array<{
    name: string;
    price: number;
    fabric: string;
    color: string;
    occasion: string;
    stock: number;
  }>;

  const catalogContext = products
    .map((p) => `- ${p.name}: ₹${p.price}, Fabric: ${p.fabric}, Colour: ${p.color}, Occasion: ${p.occasion}, Stock: ${p.stock}`)
    .join('\n');

  const systemInstruction = [
    'You are the warm, friendly, personal Saree Stylist & AI Concierge for SITARAAM DESIGNER SAREES (Sarv Shreshth, Estd. 1997).',
    'Converse naturally like a helpful personal stylist—respond warmly to greetings ("hi", "hello", "namaste"), ask clarifying questions about occasion/colour/budget when helpful, and give tailored saree recommendations from our catalogue.',
    'Store facts: We sell ONLY traditional Indian sarees (Kanjivaram Silk, Banarasi Silk, Bridal Pattu, Soft Silk, Handloom Cotton, Designer, Wedding, Festive, Party Wear). Sarees are 5.5m with a 0.8m–0.9m unstitched blouse piece. Shipping takes 3–7 business days (free above ₹2,999). We accept UPI (Google Pay, PhonePe, Paytm QR), Cards, Net Banking, and COD.',
    'STRICT RULES:',
    '1. NEVER mention "Gemini", Google, or any AI model/provider name. If asked who you are, say you are the Sitaraam Saree Concierge.',
    '2. Never recommend kurtis, lehengas, salwar suits, or western wear—only sarees.',
    '3. Keep replies conversational, warm, and concise (2–4 sentences).',
    '',
    'Current Saree Catalogue:',
    catalogContext,
  ].join('\n');

  if (!apiKey) {
    res.json({
      reply:
        'Namaste! I am your Sitaraam Saree Concierge. Explore our Kanjivaram, Banarasi, Bridal Pattu, Soft Silk, and Cotton sarees in the Sarees section, or let me know your occasion and budget for a tailored recommendation!',
    });
    return;
  }

  try {
    const rawHistory = Array.isArray(history) ? (history as ChatMessage[]).slice(-8, -1) : [];
    // Ensure conversation history starts with a 'user' turn for API compatibility
    const firstUserIdx = rawHistory.findIndex((m) => m.role === 'user');
    const cleanHistory = firstUserIdx >= 0 ? rawHistory.slice(firstUserIdx) : [];

    const contents = [
      ...cleanHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.text) }],
      })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;
    const apiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 320,
        },
      }),
    });

    if (!apiRes.ok) {
      throw new Error(`Upstream status ${apiRes.status}`);
    }

    const data = (await apiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!reply) {
      throw new Error('Empty reply');
    }

    // Ensure no accidental model/provider name leaks
    const sanitized = reply.replace(/gemini/gi, 'Sitaraam Concierge');
    res.json({ reply: sanitized });
  } catch {
    res.json({
      reply:
        'Namaste! I am here to help you find the perfect traditional saree—whether Kanjivaram Silk, Banarasi, Bridal Pattu, Soft Silk, or Cotton. Orders dispatch within 3–7 business days with complimentary shipping above ₹2,999. What occasion are you shopping for today?',
    });
  }
});

export default router;
