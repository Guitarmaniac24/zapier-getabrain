'use strict';

const { BASE_URL, simplifyAnswer, tidyInput } = require('../lib/content');

const TERMINAL = ['completed', 'cancelled', 'failed', 'expired', 'rejected', 'moderation_hold'];

// Gets a question with its answers so far. Zapier searches return a list: one result per question.
const perform = async (z, bundle) => {
  const id = encodeURIComponent(String(tidyInput(bundle.inputData).query_id || ''));
  const q = (await z.request({ url: `${BASE_URL}/queries/${id}` })).data;
  const answers = [];
  let offset = 0;
  for (;;) {
    const page = (await z.request({ url: `${BASE_URL}/queries/${id}/responses`, params: { limit: 100, offset } })).data;
    const rows = page.responses || [];
    answers.push(...rows);
    if (!page.has_more || rows.length === 0) break;
    offset += rows.length;
  }
  const complete = Number(q.completed_responses || 0) >= Number(q.required_responses || 1);
  return [
    {
      id: q.id,
      query_id: q.id,
      status: q.status,
      type: q.type,
      title: q.title,
      complete,
      finished: complete || TERMINAL.includes(String(q.status)),
      required_responses: q.required_responses,
      completed_responses: q.completed_responses,
      test_mode: q.test_mode,
      answers: answers.map(simplifyAnswer),
      first_answer: answers[0] ? answers[0].response_data : null,
    },
  ];
};

module.exports = {
  key: 'find_answers',
  noun: 'Answers',
  display: {
    label: 'Find Answers',
    description: 'Gets a question\'s status and the answers collected so far.',
  },
  operation: {
    inputFields: [
      { key: 'query_id', label: 'Question', required: true, dynamic: 'recent_questions.id.title', helpText: 'Pick a recent question, or map the `id` returned by Ask a Question.' },
    ],
    perform,
    sample: {
      id: '6f1c2a90-0000-4000-8000-000000000000',
      query_id: '6f1c2a90-0000-4000-8000-000000000000',
      status: 'completed',
      type: 'yes_no',
      title: 'Is this tweet draft safe to post?',
      complete: true,
      finished: true,
      required_responses: 1,
      completed_responses: 1,
      test_mode: false,
      answers: [
        { id: 'a1b2c3d4-0000-4000-8000-000000000000', answer: { answer: 'yes', explanation: 'Clear and on brand' }, submitted_at: '2026-12-03T12:04:00.000Z', quality_score: null, simulated: false },
      ],
      first_answer: { answer: 'yes', explanation: 'Clear and on brand' },
    },
  },
};
