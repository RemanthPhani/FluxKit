// Property-based test for AntivirusQuestService
import fc from 'fast-check';
import { AntivirusQuestService } from './antivirus-quest.service';

describe('AntivirusQuestService PBT', () => {
  it('countKeys always returns integer in [1,50]', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      const service = new AntivirusQuestService();
      const count = service.countKeys(s);
      return Number.isInteger(count) && count >= 1 && count <= 50;
    }));
  });
});
