import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import logger from './logger.js';

/**
 * Calls OpenAI to generate personalized email content.
 */
async function callOpenAI(prompt, apiKey) {
  const openai = new OpenAI({ apiKey });
  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.95,
    max_tokens: 600
  });
  return response.choices[0].message.content.trim();
}

/**
 * Calls Google Gemini to generate personalized email content.
 * Supports both AIza... API keys and AQ. OAuth tokens from Google AI Studio.
 */
async function callGemini(prompt, apiKey) {
  // AQ. tokens use Bearer auth header; AIza keys use ?key= query param
  const isOAuthToken = apiKey.startsWith('AQ.');
  const url = isOAuthToken
    ? 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'
    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const headers = { 'Content-Type': 'application/json' };
  if (isOAuthToken) headers['Authorization'] = `Bearer ${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }]
    })
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(`Gemini ${res.status}: ${err?.error?.message || res.statusText}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

/**
 * Calls Groq (free, fast Llama-based AI) to generate personalized email content.
 * API key starts with gsk_ — get one free at console.groq.com
 */
async function callGroq(prompt, apiKey) {
  const groq = new Groq({ apiKey });
  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.9,
    max_tokens: 600
  });
  return response.choices[0].message.content.trim();
}

/**
 * Builds a human-sounding AI prompt.
 * Specifically instructs the AI to avoid corporate clichés and sound like a real person.
 */
function buildPrompt(lead, senderName = 'the team') {
  const { name, company, industry, website } = lead;
  const firstName = name.split(' ')[0];
  const industryCtx = industry ? `in the ${industry} space` : '';

  const websiteSection = website
    ? `They have a website at ${website}. Reference 1-2 very specific things that a ${industry || 'business'} website often struggles with (e.g. slow load, outdated design, no clear call-to-action, not mobile-friendly, no blog/SEO). Be specific — not generic.`
    : `They have no website yet. Briefly mention one real-world consequence of not being online (e.g. losing customers who Google them, competitors getting found first). Keep it light, not preachy.`;

  return `Write a short cold outreach email from ${senderName} to ${firstName} at ${lead.company} ${industryCtx}.

Context: ${websiteSection}

Rules — follow ALL of these strictly:
- Write like a real human, not a marketer. Casual and direct.
- NO corporate buzzwords: no "leverage", "synergy", "cutting-edge", "credibility", "holistic", "streamline", "reach out", "touch base", "online visibility"
- Keep it SHORT — max 4 sentences in the body. Don't over-explain.
- DON'T start with "I hope this email finds you well" or any version of it
- DON'T list bullet points
- Sound a little curious about their business, not salesy
- End with ONE low-key question, not a hard pitch
- Subject line should be casual — like something a real person sends, not a marketing headline

Reply ONLY with valid JSON, no markdown:
{"subject": "...", "body": "..."}`;
}

/**
 * Mock generator with multiple human-sounding variations.
 * Randomly picks a variant so emails don't all sound the same.
 */
function generateMockEmail(lead) {
  const firstName = lead.name.split(' ')[0];
  const co = lead.company;
  const ind = lead.industry || '';
  const hasWebsite = !!lead.website;

  const websiteVariants = [
    {
      subject: `quick question about ${co}`,
      body: `Hey ${firstName},\n\nStumbled across ${co} while looking at ${ind} businesses in the area. Noticed the site could use some love — especially on mobile. Lots of people browse on their phones now and a slow or clunky experience tends to push them away pretty fast.\n\nNot trying to sell you anything right now — genuinely curious if that's something you've been thinking about fixing?\n\nCheers`
    },
    {
      subject: `thought about ${co}'s site`,
      body: `Hi ${firstName},\n\nI was checking out ${co}'s website and had a quick thought — the design looks like it might be a few years old, which honestly isn't a big deal, but it can affect how new visitors perceive the business.\n\nWould it be useful to get a few specific ideas on what could be updated? Happy to share them whether or not we end up working together.\n\n– ${firstName[0]}`
    },
    {
      subject: `re: ${co} online`,
      body: `Hey ${firstName} — hope this isn't too random.\n\nI work with a few ${ind} businesses and noticed ${co} came up. Took a quick look at your site and had some thoughts on the loading speed — it's a bit slow, which Google tends to penalise in search rankings.\n\nWorth a quick chat, or would you prefer I just send over some notes? Totally up to you.\n\nThanks`
    }
  ];

  const noWebsiteVariants = [
    {
      subject: `${co} — quick thought`,
      body: `Hey ${firstName},\n\nI was trying to look up ${co} online and couldn't find a website — which made me wonder if you're getting as many enquiries as you could be. A lot of people Google before they call${ind ? `, especially in ${ind}` : ''}.\n\nIs that something you've thought about, or is it just not a priority right now? No pitch, just curious.\n\nCheers`
    },
    {
      subject: `noticed ${co} isn't online yet`,
      body: `Hi ${firstName},\n\nI work with${ind ? ` a few ${ind} businesses and` : ''} noticed ${co} doesn't have a website yet. Totally fine — but I've seen competitors in the space pick up a lot of customers just by showing up in Google search.\n\nWould it be helpful to see what a simple site could look like for a business like yours? Just a thought.\n\n– Outreach AI`
    },
    {
      subject: `quick one for ${firstName}`,
      body: `Hey ${firstName},\n\nI tried to find ${co} online and drew a blank.${ind ? ` For a ${ind} business, that` : ' That'} can mean missing out on people who are actively looking right now — they just can't find you.\n\nHave you looked into getting something basic up, or is it something that's been on the back burner?\n\nEither way — happy to chat if it's useful.`
    }
  ];

  const variants = hasWebsite ? websiteVariants : noWebsiteVariants;
  // Pick a random variant so bulk sends don't all look identical
  return variants[Math.floor(Math.random() * variants.length)];
}

/**
 * Main AI generation function with automatic provider failover.
 * Tries OpenAI first, falls back to Gemini, then falls back to human-sounding mock.
 */
export async function generateEmail(lead, settings) {
  const prompt = buildPrompt(lead, settings?.companyName || 'Our Team');
  const openaiKey = settings?.openaiApiKey || process.env.OPENAI_API_KEY;
  const geminiKey = settings?.geminiApiKey || process.env.GEMINI_API_KEY;
  const groqKey   = settings?.groqApiKey   || process.env.GROQ_API_KEY;

  // Validates key format (not empty, not doubled/corrupted)
  const isValidKey = (key, prefix) =>
    key && key.length > 20 && key.startsWith(prefix) && key.indexOf(prefix, 1) === -1;

  // 1. Try OpenAI first (sk-...)
  if (isValidKey(openaiKey, 'sk-')) {
    try {
      logger.info(`Generating email via OpenAI for lead: ${lead.name}`);
      const raw = await callOpenAI(prompt, openaiKey);
      return JSON.parse(raw);
    } catch (err) {
      const detail = err?.status ? `HTTP ${err.status}: ${err.message}` : err.message;
      logger.warn(`OpenAI failed for ${lead.name}: ${detail}. Trying Groq...`);
    }
  }

  // 2. Fallback to Groq (gsk_... — free at console.groq.com)
  if (isValidKey(groqKey, 'gsk_')) {
    try {
      logger.info(`Generating email via Groq (Llama) for lead: ${lead.name}`);
      const raw = await callGroq(prompt, groqKey);
      const cleaned = raw.replace(/```json|```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err) {
      logger.warn(`Groq failed for ${lead.name}: ${err.message}. Trying Gemini...`);
    }
  }

  // 3. Fallback to Gemini (AIza... API key or AQ. OAuth token from AI Studio)
  const isValidGeminiKey = geminiKey && geminiKey.length > 10 &&
    (geminiKey.startsWith('AIza') || geminiKey.startsWith('AQ.'));
  if (isValidGeminiKey) {
    try {
      logger.info(`Generating email via Gemini for lead: ${lead.name}`);
      const raw = await callGemini(prompt, geminiKey);
      const cleaned = raw.replace(/```json|```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err) {
      logger.error(`Gemini also failed for ${lead.name}: ${err.message}`);
    }
  }

  // 4. Final fallback: human-sounding random mock
  logger.warn(`Using mock email for ${lead.name} — add GROQ_API_KEY in .env for free real AI generation.`);
  return generateMockEmail(lead);
}
