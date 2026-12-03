import fc from 'fast-check';
import { AntivirusQuestService } from './antivirus-quest.service';

describe('Property-based tests for AntivirusQuestService', () => {
  let service: AntivirusQuestService;
  beforeEach(() => { service = new AntivirusQuestService(); });

  it('Property 1: countKeys always returns [1, 50]', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      const count = service.countKeys(s);
      return count >= 1 && count <= 50;
    }));
  });

  it('Property 2: Level Environment Period-Five Cycling', () => {
    fc.assert(fc.property(fc.nat(), (levelIndex) => {
      const envIndex = service.getEnvironmentIndex(levelIndex);
      return envIndex === levelIndex % 5 && envIndex >= 0 && envIndex <= 4;
    }));
  });

  it('Property 3: validateKeyArrangement returns true when arranged matches extracted', () => {
    fc.assert(fc.property(fc.string({ minLength: 1 }), (s) => {
      const keys = service.extractKeys(s);
      return service.validateKeyArrangement(keys, s);
    }));
  });
});
