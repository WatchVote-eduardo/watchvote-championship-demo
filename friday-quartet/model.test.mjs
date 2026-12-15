import test from 'node:test';
import assert from 'node:assert/strict';
import { watches, reasons, experiences, resultFor, loadVotes } from './model.mjs';

const yesVote = { choice: 'yes', reasons: [reasons[0], reasons[2]], experience: experiences[2] };
test('each watch adds exactly one vote and reports complementary integer percentages', () => {
  for (const watch of watches) {
    for (const choice of ['yes', 'no']) {
      const vote = { ...yesVote, choice };
      const results = resultFor(watch, vote);
      assert.equal(results.total, watch.yes + watch.no + 1);
      assert.equal(results.yes, watch.yes + Number(choice === 'yes'));
      assert.equal(results.no, watch.no + Number(choice === 'no'));
      assert.equal(results.yesPercent + results.noPercent, 100);
      assert.ok(Number.isInteger(results.yesPercent));
      assert.deepEqual(resultFor(watch, vote), results, 'rendering again must not add another vote');
    }
  }
});
test('storage recovers valid votes but rejects corrupt, unrelated, or incomplete ballots', () => {
  assert.deepEqual(loadVotes('{broken'), {});
  assert.deepEqual(loadVotes(null), {});
  assert.deepEqual(loadVotes('[]'), {});
  assert.deepEqual(loadVotes(JSON.stringify({ 5007: yesVote, unknown: yesVote, 4882: { ...yesVote, reasons: [] }, 4880: { ...yesVote, experience: 'unknown' }, 4878: { ...yesVote, choice: 'maybe' } })), { 5007: yesVote });
  assert.deepEqual(loadVotes(JSON.stringify({ 5007: { ...yesVote, reasons: ['invented'] } })), {});
});
test('reset restores original sample counts without counting invalid stored ballots', () => {
  const watch = watches[0];
  assert.equal(resultFor(watch, yesVote).yes, 27);
  assert.deepEqual(resultFor(watch, loadVotes('{}')[watch.id]), { yes: 26, no: 18, total: 44, yesPercent: 59, noPercent: 41 });
  assert.equal(resultFor(watch, { choice: 'yes' }).total, 44);
});
