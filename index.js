'use strict';

const authentication = require('./authentication');
const { befores, afters } = require('./middleware');
const questionCompleted = require('./triggers/question_completed');
const recentQuestions = require('./triggers/recent_questions');
const askQuestion = require('./creates/ask_question');
const findAnswers = require('./searches/find_answers');

module.exports = {
  version: require('./package.json').version,
  platformVersion: require('zapier-platform-core').version,
  authentication,
  beforeRequest: befores,
  afterResponse: afters,
  triggers: { [questionCompleted.key]: questionCompleted, [recentQuestions.key]: recentQuestions },
  creates: { [askQuestion.key]: askQuestion },
  searches: { [findAnswers.key]: findAnswers },
  searchOrCreates: {},
  flags: { cleanInputData: false },
};
