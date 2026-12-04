'use strict';

const { BASE_URL, QUERY_TYPES, tidyInput } = require('../lib/content');

// Polls the newest completed questions. GET /queries sorts by created_at (newest first), not completed_at;
// Zapier dedupes by id, so a question that completes later still triggers once when it appears here.
const perform = async (z, bundle) => {
  const input = tidyInput(bundle.inputData);
  const params = { status: 'completed', limit: 50 };
  if (input.type) params.type = input.type;
  const response = await z.request({ url: `${BASE_URL}/queries`, params });
  const queries = response.data.data || [];
  if (input.include_answers === false) return queries;
  const out = [];
  for (const q of queries.slice(0, 10)) {
    const r = await z.request({
      url: `${BASE_URL}/queries/${encodeURIComponent(q.id)}/responses`,
      params: { limit: 100 },
    });
    out.push({ ...q, answers: r.data.responses || [] });
  }
  return out.concat(queries.slice(10));
};

module.exports = {
  key: 'question_completed',
  noun: 'Question',
  display: {
    label: 'Question Completed',
    description: 'Triggers when one of your questions has all the answers it asked for.',
  },
  operation: {
    type: 'polling',
    inputFields: [
      {
        key: 'type',
        label: 'Question Type',
        choices: QUERY_TYPES,
        required: false,
        helpText: 'Only trigger for this type. Leave empty for every type.',
      },
      {
        key: 'include_answers',
        label: 'Include Answers',
        type: 'boolean',
        default: 'true',
        helpText: 'Adds the answers to each question (one extra request per question).',
      },
    ],
    perform,
    sample: {
      id: '6f1c2a90-0000-4000-8000-000000000000',
      type: 'yes_no',
      title: 'Is this tweet draft safe to post?',
      status: 'completed',
      required_responses: 1,
      completed_responses: 1,
      test_mode: false,
      created_at: '2026-12-03T12:00:00.000Z',
      completed_at: '2026-12-03T12:04:00.000Z',
      answers: [
        {
          id: 'a1b2c3d4-0000-4000-8000-000000000000',
          response_data: { answer: 'yes', explanation: 'Clear and on brand' },
          submitted_at: '2026-12-03T12:04:00.000Z',
          quality_score: null,
          simulated: false,
        },
      ],
    },
  },
};
