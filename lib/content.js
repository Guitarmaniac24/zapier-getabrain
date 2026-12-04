'use strict';

// Shared GetABrain request building. Ported from n8n-nodes-getabrain (nodes/GetABrain/content.ts)
// so every integration builds the same content_data for POST /queries.

const BASE_URL = 'https://www.getabrain.ai/api/v1';

// The 13 query types GetABrain sells today (LIVE_QUERY_TYPE_NAMES in the GetABrain API).
const QUERY_TYPES = {
  yes_no: 'Yes / No',
  multiple_choice: 'Multiple Choice',
  rating_scale: 'Rating Scale',
  sentiment: 'Sentiment',
  ranking: 'Ranking',
  ab_test: 'A/B Test',
  text: 'Text (short answer)',
  free_form_text: 'Free-Form Text (long answer)',
  image_analysis: 'Image Analysis',
  image_comparison: 'Image Comparison',
  image_selection: 'Image Selection',
  video_review: 'Video Review',
  audio_review: 'Audio Review',
};

const SPEEDS = {
  relaxed: 'Relaxed (minimum pay)',
  standard: 'Standard',
  fast: 'Fast',
  rush: 'Rush (highest pay, picked up first)',
};

const SENTIMENTS = ['very_positive', 'positive', 'neutral', 'negative', 'very_negative'];

const RATING_SCALES = { '1-5': [1, 5], '1-10': [1, 10], '0-100': [0, 100], stars: [1, 5] };

// A list field may arrive as an array (Zapier list input), one entry per line, or comma separated.
function splitList(value) {
  if (Array.isArray(value)) return value.map((s) => String(s).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];
  const lines = value.split(/\r?\n/);
  const parts = lines.length > 1 ? lines : value.split(',');
  return parts.map((s) => s.trim()).filter(Boolean);
}

const ids = (n) =>
  Array.from(
    { length: n },
    (_, i) => String.fromCharCode(97 + (i % 26)) + (i >= 26 ? String(Math.floor(i / 26)) : '')
  );

function buildContentData(input) {
  const q = String(input.question || '').trim();
  const c = { question: q };
  const choices = splitList(input.choices);
  const images = splitList(input.image_urls);
  const keys = ids(Math.max(choices.length, images.length));
  const duration = Number(input.media_duration_seconds) || 60;

  switch (input.type) {
    case 'multiple_choice':
      c.options = choices.map((text, i) => ({ id: keys[i], text }));
      break;
    case 'ranking':
      c.items = choices.map((text, i) => ({ id: keys[i], text }));
      c.max_items = choices.length;
      break;
    case 'sentiment':
      c.subject = q;
      c.sentiment_options = SENTIMENTS;
      break;
    case 'rating_scale': {
      const scale = RATING_SCALES[input.rating_scale] ? input.rating_scale : '1-5';
      c.scale_type = scale;
      c.scale_min = RATING_SCALES[scale][0];
      c.scale_max = RATING_SCALES[scale][1];
      break;
    }
    case 'free_form_text':
      c.prompt = q;
      break;
    case 'image_comparison':
      c.images = images.map((url, i) => ({ id: keys[i], url }));
      c.comparison_type = 'preference';
      break;
    case 'image_selection':
      c.images = images.map((url, i) => ({ id: keys[i], url }));
      c.min_selections = 1;
      c.max_selections = Math.max(1, images.length);
      c.selection_criteria = q;
      break;
    case 'image_analysis':
      c.image_url = images[0] || '';
      break;
    case 'ab_test':
      c.variant_a = { description: String(input.variant_a || '').trim() };
      c.variant_b = { description: String(input.variant_b || '').trim() };
      break;
    case 'video_review':
      c.video_url = String(input.media_url || '').trim();
      c.video_duration_seconds = duration;
      c.review_aspects = ['overall'];
      break;
    case 'audio_review':
      c.audio_url = String(input.media_url || '').trim();
      c.audio_duration_seconds = duration;
      c.review_aspects = ['overall'];
      break;
    default:
      break;
  }
  let extra = input.extra_content;
  if (typeof extra === 'string' && extra.trim()) extra = JSON.parse(extra);
  return { ...c, ...(extra && typeof extra === 'object' ? extra : {}) };
}

// A title is required (5 to 255 characters); default it from the question.
function titleFrom(question, title) {
  const t = String(title || '').trim() || String(question || '').trim().replace(/\s+/g, ' ');
  const padded = t.length >= 5 ? t : `Question: ${t}`;
  return padded.length > 255 ? `${padded.slice(0, 252)}...` : padded;
}

// Builds the POST /queries body from flat input fields (shared by every action).
function buildQueryBody(input) {
  const body = {
    type: input.type,
    title: titleFrom(input.question, input.title),
    content_data: buildContentData(input),
    required_responses: Number(input.required_responses) || 1,
  };
  if (input.description) body.description = input.description;
  if (input.bid_amount !== undefined && input.bid_amount !== null && input.bid_amount !== '') {
    body.bid_amount_cents = Math.round(Number(input.bid_amount) * 100);
  } else if (input.speed) {
    body.speed = input.speed;
  }
  if (input.expires_in_hours) body.expires_in_hours = Number(input.expires_in_hours);
  if (Number(input.min_worker_quality) > 0) body.min_worker_quality = Number(input.min_worker_quality);
  if (input.webhook_url) body.webhook_url = input.webhook_url;
  return body;
}

// One answer: what the person said, plus when and whether it was simulated (test-mode key).
function simplifyAnswer(r) {
  return {
    id: r.id,
    answer: r.response_data,
    submitted_at: r.submitted_at,
    quality_score: r.quality_score === undefined ? null : r.quality_score,
    simulated: r.simulated === true,
  };
}

// We set flags.cleanInputData=false (Zapier's recommendation), so we tidy input ourselves:
// trim strings, drop empty ones, and read Zapier's "true"/"false" strings as booleans.
function tidyInput(input) {
  const out = {};
  for (const [k, v] of Object.entries(input || {})) {
    if (typeof v === 'string') {
      const t = v.trim();
      if (t === '') continue;
      out[k] = t === 'true' ? true : t === 'false' ? false : t;
    } else if (Array.isArray(v)) {
      out[k] = v.map((x) => (typeof x === 'string' ? x.trim() : x)).filter((x) => x !== '');
    } else out[k] = v;
  }
  return out;
}

module.exports = {
  tidyInput,
  BASE_URL,
  QUERY_TYPES,
  SPEEDS,
  splitList,
  buildContentData,
  titleFrom,
  buildQueryBody,
  simplifyAnswer,
};
