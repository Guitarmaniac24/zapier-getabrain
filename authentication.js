'use strict';

const { BASE_URL } = require('./lib/content');

module.exports = {
  type: 'custom',
  fields: [
    {
      key: 'apiKey',
      label: 'API Key',
      required: true,
      type: 'string',
      helpText:
        'Your GetABrain API key (starts with `gab_k_`). Create one in the [requestor dashboard](https://www.getabrain.ai/requestor/dashboard) under API Keys. A test-mode key returns simulated answers and never reaches real people.',
    },
    {
      key: 'apiSecret',
      label: 'API Secret',
      required: true,
      type: 'password',
      helpText: 'The secret shown once when you created the key in the [requestor dashboard](https://www.getabrain.ai/requestor/dashboard).',
    },
  ],
  test: {
    url: `${BASE_URL}/queries`,
    params: { limit: 1 },
  },
  // Key ids are not secret, but show only the last 4 characters.
  connectionLabel: (z, bundle) => `GetABrain key ...${String(bundle.authData.apiKey || '').slice(-4)}`,
};
