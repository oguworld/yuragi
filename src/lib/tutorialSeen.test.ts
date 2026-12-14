import { beforeEach, describe, expect, it } from 'vitest';
import { hasSeenTutorial, markTutorialSeen } from './tutorialSeen';

beforeEach(() => {
  localStorage.clear();
});

describe('tutorialSeen', () => {
  it('is false until markTutorialSeen is called', () => {
    expect(hasSeenTutorial()).toBe(false);
    markTutorialSeen();
    expect(hasSeenTutorial()).toBe(true);
  });
});
