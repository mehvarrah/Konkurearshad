import test from 'node:test';
import assert from 'node:assert/strict';
import {QUESTION_BANK} from '../data/questionBank';
import {
  computeSubtopicMastery,
  generateWeeklyPlan,
  getMissedQuestionIds,
  selectQuizSession,
} from './adaptiveEngine';
import type {PersistedProgress} from '../types/exam';

test('selectQuizSession adaptive mode prioritizes missed questions over mastered ones', () => {
  const now = 1_700_000_000_000;
  const qFirst = QUESTION_BANK[0];
  const qSecond = QUESTION_BANK[1];

  const progress: PersistedProgress = {
    attempts: [
      {
        questionId: qFirst.id,
        subject: qFirst.subject,
        subtopicId: qFirst.subtopicId,
        selectedOption: qFirst.correctOption,
        isCorrect: true,
        timeSpentSeconds: 30,
        timestamp: now - 1000,
        mode: 'adaptive',
      },
      {
        questionId: qSecond.id,
        subject: qSecond.subject,
        subtopicId: qSecond.subtopicId,
        selectedOption: 1,
        isCorrect: false,
        timeSpentSeconds: 50,
        timestamp: now - 500,
        mode: 'adaptive',
      },
    ],
    bookmarkedIds: [],
    targetExamDate: '2027-04-29',
  };

  const session = selectQuizSession(QUESTION_BANK, progress, {mode: 'adaptive', limit: 5}, now);
  assert.equal(session[0].id, qSecond.id);
  assert.ok(!session.slice(0, 3).some((q) => q.id === qFirst.id));
});

test('getMissedQuestionIds removes questions once answered correctly on retry', () => {
  const missed = getMissedQuestionIds([
    {questionId: 'a', subject: 'math', subtopicId: 'm', selectedOption: 1, isCorrect: false, timeSpentSeconds: 30, timestamp: 1, mode: 'custom'},
    {questionId: 'a', subject: 'math', subtopicId: 'm', selectedOption: 2, isCorrect: true, timeSpentSeconds: 20, timestamp: 2, mode: 'custom'},
    {questionId: 'b', subject: 'geotech', subtopicId: 'g', selectedOption: 4, isCorrect: false, timeSpentSeconds: 40, timestamp: 3, mode: 'custom'},
  ]);
  assert.deepEqual(missed, ['b']);
});

test('computeSubtopicMastery assigns highest priority to high-ROI weak subtopics', () => {
  const mastery = computeSubtopicMastery(
    QUESTION_BANK,
    [
      {questionId: 'geo-q1', subject: 'geotech', subtopicId: 'geo-consolidation', selectedOption: 1, isCorrect: false, timeSpentSeconds: 40, timestamp: 1, mode: 'adaptive'},
      {questionId: 'flu-q1', subject: 'fluids', subtopicId: 'fluids-open-channel', selectedOption: 3, isCorrect: true, timeSpentSeconds: 30, timestamp: 2, mode: 'adaptive'},
    ],
    {'geo-consolidation': 98, 'fluids-open-channel': 97},
  );
  const geo = mastery.find((m) => m.subtopicId === 'geo-consolidation')!;
  const flu = mastery.find((m) => m.subtopicId === 'fluids-open-channel')!;
  assert.ok(geo.priorityScore > flu.priorityScore);
});

test('generateWeeklyPlan scales question load with daily minutes and prioritizes review on day 1', () => {
  const mastery = computeSubtopicMastery(QUESTION_BANK, [], {'geo-consolidation': 98});
  const plan15 = generateWeeklyPlan(mastery, 3, 15, 120);
  const plan60 = generateWeeklyPlan(mastery, 3, 60, 120);

  assert.equal(plan15.length, 7);
  assert.equal(plan60.length, 7);
  assert.equal(plan15[0].actionType, 'review');
  assert.equal(plan60[0].actionType, 'review');
  assert.ok(plan60[6].targetQuestions > plan15[6].targetQuestions);
  assert.equal(plan15[3].actionType, 'sprint');
  assert.equal(plan15[6].actionType, 'drill');
});

