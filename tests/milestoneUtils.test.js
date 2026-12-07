import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getMilestoneInfo } from '../src/utils/milestoneUtils.js';

describe('milestoneUtils', () => {
  it('computes next milestone and progress for 0..100+ completions', () => {
    const atZero = getMilestoneInfo(0);
    assert.equal(atZero.nextMilestone, 25);
    assert.equal(atZero.remainingToNext, 25);
    assert.equal(atZero.latestMilestone, null);
    assert.deepEqual(atZero.visibleMilestones.slice(0, 3), [25, 50, 100]);

    const at25 = getMilestoneInfo(25);
    assert.equal(at25.latestMilestone, 25);
    assert.equal(at25.nextMilestone, 50);
    assert.equal(at25.remainingToNext, 25);
    assert.equal(at25.progressPercent, 50);
    assert.deepEqual(at25.achievedMilestones, [25]);

    const at50 = getMilestoneInfo(50);
    assert.equal(at50.latestMilestone, 50);
    assert.equal(at50.nextMilestone, 100);
    assert.equal(at50.progressPercent, 50);

    const at100 = getMilestoneInfo(100);
    assert.equal(at100.latestMilestone, 100);
    assert.equal(at100.nextMilestone, 150);
    assert.deepEqual(at100.achievedMilestones, [25, 50, 100]);

    const at1050 = getMilestoneInfo(1050);
    assert.equal(at1050.latestMilestone, 1000);
    assert.equal(at1050.nextMilestone, 1500);
  });
});
