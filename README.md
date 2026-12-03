# GetABrain for Zapier

A [Zapier Platform CLI](https://docs.zapier.com/platform/build-cli/overview) integration for
[GetABrain](https://www.getabrain.ai), the human-in-the-loop API. A Zap asks a question, verified US people
answer it, and the answers come back as structured data for the next step.

Use it when an automation needs a human judgment call: is this image okay to post, which headline reads
better, does this reply sound rude, rank these product names.

## What it does

| Kind | Name | What it does |
|---|---|---|
| Action | **Ask a Question** | Posts a question (13 types: Yes / No, Multiple Choice, Rating Scale, Sentiment, Ranking, A/B Test, Text, Free-Form Text, Image Analysis, Image Comparison, Image Selection, Video Review, Audio Review). Fields change with the type. |
| Trigger | **Question Completed** | Polls your questions and fires once per question that has all its answers, with the answers attached. |
| Search | **Find Answers** | Gets a question's status and the answers so far (pick from your recent questions or map an id). |

A Zapier step can't wait for a person, so the usual pattern is two Zaps:

1. Something happens > **GetABrain: Ask a Question**.
2. **GetABrain: Question Completed** > use `answers[0].response_data` (or `first_answer` from Find Answers) in the next step.

## Connect your account

1. Sign up as a requestor at [getabrain.ai](https://www.getabrain.ai) and verify your email.
2. In the requestor dashboard, open **API Keys** and create a key. Copy the secret: it is shown once.
3. In Zapier, connect GetABrain with the **API Key** (`gab_k_...`) and **API Secret**.

The integration sends them as the `X-API-Key` and `X-API-Secret` headers to `https://www.getabrain.ai/api/v1`.

## Testing without real people

A **test-mode** key (dashboard, or `POST /api/v1/requestor/keys` with `{"mode":"test"}`) never reaches people:
answers are simulated right away and marked `simulated: true`. See [pricing](https://www.getabrain.ai/pricing)
for what test-mode and live questions cost.

## Development

```bash
npm install
npm test                       # unit tests; live round trip too when GAB_E2E_KEY / GAB_E2E_SECRET are set
npx zapier-platform validate   # schema + Zapier's publishing checks (no login needed)
```

`GAB_E2E_KEY` and `GAB_E2E_SECRET` must be a **test-mode** key. The live test asks one Multiple Choice
question, reads the simulated answer through Find Answers and the trigger, and checks that a too-low pay
amount comes back with the API's readable error.

Publishing (account owner only): `npx zapier-platform login`, `npx zapier-platform register "GetABrain"`,
`npx zapier-platform push`, then submit for review in the Zapier developer dashboard.

API reference: [getabrain.ai/docs/api](https://www.getabrain.ai/docs/api). License: MIT.
