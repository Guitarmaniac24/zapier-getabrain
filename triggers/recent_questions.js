'use strict';

const { BASE_URL } = require('../lib/content');

// Hidden trigger that feeds the Question dropdown in Find Answers.
const perform = async (z, bundle) => {
  const limit = 50;
  const offset = (bundle.meta && bundle.meta.page ? bundle.meta.page : 0) * limit;
  const response = await z.request({ url: `${BASE_URL}/queries`, params: { limit, offset } });
  return response.data.data || [];
};

module.exports = {
  key: 'recent_questions',
  noun: 'Question',
  display: { label: 'Recent Questions', description: 'Lists your recent questions for dropdowns.', hidden: true },
  operation: {
    perform,
    canPaginate: true,
    sample: { id: '6f1c2a90-0000-4000-8000-000000000000', title: 'Is this tweet draft safe to post?', status: 'active' },
  },
};
