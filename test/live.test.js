'use strict';

// One real round trip against https://www.getabrain.ai with a TEST-MODE key (simulated answers,
// never reaches people). Runs only when GAB_E2E_KEY and GAB_E2E_SECRET are set.
const zapier = require('zapier-platform-core');
const App = require('../index');

const appTester = zapier.createAppTester(App);
const key = process.env.GAB_E2E_KEY;
const secret = process.env.GAB_E2E_SECRET;
const live = key && secret ? describe : describe.skip;

live('live round trip (test-mode key)', () => {
  const authData = { apiKey: key, apiSecret: secret };

  it('passes the auth test', async () => {
    const res = await appTester(App.authentication.test, { authData });
    expect(Array.isArray(res.data)).toBe(true);
  });

  it('rejects a bad secret with a readable message', async () => {
    await expect(
      appTester(App.authentication.test, { authData: { apiKey: key, apiSecret: 'wrong' } })
    ).rejects.toThrow(/./);
  });

  let queryId;
  it('asks a question', async () => {
    const q = await appTester(App.creates.ask_question.operation.perform, {
      authData,
      inputData: { type: 'multiple_choice', question: 'Which color reads best on a lime background?', choices: ['Black', 'White'], required_responses: 1 },
    });
    expect(q.id).toBeTruthy();
    expect(q.test_mode).toBe(true);
    queryId = q.id;
  });

  it('finds the answers', async () => {
    let r;
    for (let i = 0; i < 10; i++) {
      [r] = await appTester(App.searches.find_answers.operation.perform, { authData, inputData: { query_id: queryId } });
      if (r.complete) break;
      await new Promise((ok) => setTimeout(ok, 3000));
    }
    expect(r.query_id).toBe(queryId);
    expect(r.complete).toBe(true);
    expect(r.answers[0].simulated).toBe(true);
  });

  it('lists the completed question in the trigger', async () => {
    const rows = await appTester(App.triggers.question_completed.operation.perform, { authData, inputData: { include_answers: true } });
    const hit = rows.find((q) => q.id === queryId);
    expect(hit).toBeTruthy();
    expect(hit.answers.length).toBeGreaterThan(0);
  });

  it('surfaces the API error message on a bad request', async () => {
    await expect(
      appTester(App.creates.ask_question.operation.perform, { authData, inputData: { type: 'yes_no', question: 'Q?', bid_amount: 0.01 } })
    ).rejects.toThrow(/bid|minimum/i);
  });
});
