'use strict';

const { BASE_URL, QUERY_TYPES, SPEEDS, buildQueryBody, tidyInput } = require('../lib/content');

const perform = async (z, bundle) => {
  const response = await z.request({
    method: 'POST',
    url: `${BASE_URL}/queries`,
    body: buildQueryBody(tidyInput(bundle.inputData)),
  });
  return response.data;
};

const typeIs = (...types) => (type) => types.includes(type);

// Show only the fields the chosen type needs.
const typeFields = (z, bundle) => {
  const t = bundle.inputData.type;
  const fields = [];
  if (typeIs('multiple_choice', 'ranking')(t)) {
    fields.push({ key: 'choices', label: 'Choices', list: true, required: true, helpText: 'One choice (or item to rank) per entry.' });
  }
  if (typeIs('image_analysis', 'image_comparison', 'image_selection')(t)) {
    fields.push({ key: 'image_urls', label: 'Image URLs', list: true, required: true, helpText: 'Public https image URLs. Image Analysis uses the first one.' });
  }
  if (t === 'ab_test') {
    fields.push({ key: 'variant_a', label: 'Variant A', type: 'text', required: true });
    fields.push({ key: 'variant_b', label: 'Variant B', type: 'text', required: true });
  }
  if (t === 'rating_scale') {
    fields.push({ key: 'rating_scale', label: 'Rating Scale', choices: { '1-5': '1 to 5', '1-10': '1 to 10', '0-100': '0 to 100', stars: 'Stars (1 to 5)' }, default: '1-5' });
  }
  if (typeIs('video_review', 'audio_review')(t)) {
    fields.push({ key: 'media_url', label: 'Media URL', required: true, helpText: 'Video Review: a YouTube URL. Audio Review: a public audio file URL.' });
    fields.push({ key: 'media_duration_seconds', label: 'Media Length (Seconds)', type: 'integer', default: '60' });
  }
  return fields;
};

module.exports = {
  key: 'ask_question',
  noun: 'Question',
  display: {
    label: 'Ask a Question',
    description: 'Posts a question for verified people to answer. Use the Question Completed trigger or Find Answers to get the answers.',
  },
  operation: {
    inputFields: [
      { key: 'type', label: 'Question Type', required: true, choices: QUERY_TYPES, default: 'yes_no', altersDynamicFields: true },
      { key: 'question', label: 'Question', type: 'text', required: true, helpText: 'What the person should answer.' },
      typeFields,
      { key: 'required_responses', label: 'Number of Answers', type: 'integer', default: '1', helpText: 'How many different people should answer.' },
      { key: 'speed', label: 'Speed', choices: SPEEDS, required: false, helpText: 'Pay per answer as a multiple of the type minimum. Higher pay is picked up first. See [pricing](https://www.getabrain.ai/pricing).' },
      { key: 'bid_amount', label: 'Pay per Answer (USD)', type: 'number', required: false, helpText: 'An exact amount instead of Speed. Must be at least the type minimum.' },
      { key: 'title', label: 'Title', required: false, helpText: 'Defaults to the question.' },
      { key: 'description', label: 'Description', type: 'text', required: false, helpText: 'Extra context for the person answering.' },
      { key: 'expires_in_hours', label: 'Expires In (Hours)', type: 'integer', required: false },
      { key: 'min_worker_quality', label: 'Min Worker Quality', type: 'number', required: false },
      { key: 'webhook_url', label: 'Webhook URL', required: false, helpText: 'Optional https URL to receive signed answer events (needs a webhook secret set on your account).' },
      { key: 'extra_content', label: 'Extra Content (JSON)', type: 'code', required: false, helpText: 'Any type-specific content field from the [API reference](https://www.getabrain.ai/docs/api), merged last.' },
    ],
    perform,
    sample: {
      id: '6f1c2a90-0000-4000-8000-000000000000',
      type: 'yes_no',
      title: 'Is this tweet draft safe to post?',
      required_responses: 1,
      bid_amount_cents: 8,
      status: 'active',
      test_mode: false,
      created_at: '2026-12-03T12:00:00.000Z',
      expires_at: '2026-12-06T12:00:00.000Z',
    },
  },
};
