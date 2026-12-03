'use strict';

const addAuthHeaders = (request, z, bundle) => {
  request.headers = request.headers || {};
  if (bundle.authData && bundle.authData.apiKey) {
    request.headers['X-API-Key'] = bundle.authData.apiKey;
    request.headers['X-API-Secret'] = bundle.authData.apiSecret;
  }
  request.headers.Accept = 'application/json';
  return request;
};

// GetABrain errors are { error, message }: surface the readable message (e.g. a minimum bid).
const handleErrors = (response, z) => {
  if (response.status >= 400) {
    let message = '';
    try {
      const body = response.json || JSON.parse(response.content);
      message = body.message || body.error || '';
    } catch (e) {
      message = '';
    }
    throw new z.errors.Error(
      message || (response.status === 401 ? 'The API key or secret was not accepted.' : `GetABrain returned HTTP ${response.status}`),
      String(response.status),
      response.status
    );
  }
  return response;
};

module.exports = { befores: [addAuthHeaders], afters: [handleErrors] };
