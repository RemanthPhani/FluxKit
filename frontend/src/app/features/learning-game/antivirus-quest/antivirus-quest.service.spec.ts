// Antivirus Quest service tests
import { AntivirusQuestService } from './antivirus-quest.service';

describe('AntivirusQuestService', () => {
  let service: AntivirusQuestService;
  beforeEach(() => { service = new AntivirusQuestService(); });

  it('initLevel resets all state', () => { service.initLevel(5); expect(service.score$()).toBe(0); expect(service.health$()).toBe(100); expect(service.keyCount$()).toBe(0); expect(service.totalKeys$()).toBe(5); });
  it('addScore increments score', () => { service.initLevel(1); service.addScore(10); expect(service.score$()).toBe(10); });
  it('takeDamage reduces health, clamped to 0', () => { service.initLevel(1); service.takeDamage(30); expect(service.health$()).toBe(70); service.takeDamage(100); expect(service.health$()).toBe(0); });
  it('collectKey increments keyCount up to totalKeys', () => { service.initLevel(2); service.collectKey(); expect(service.keyCount$()).toBe(1); service.collectKey(); expect(service.keyCount$()).toBe(2); service.collectKey(); expect(service.keyCount$()).toBe(2); });
  it('isPlayerDead returns true when health is 0', () => { service.initLevel(1); service.takeDamage(100); expect(service.isPlayerDead()).toBe(true); });
  it('hasAllKeys returns true when all keys collected', () => { service.initLevel(2); service.collectKey(); expect(service.hasAllKeys()).toBe(false); service.collectKey(); expect(service.hasAllKeys()).toBe(true); });
  it('countKeys returns word count clamped to [1,50]', () => { expect(service.countKeys('hello world foo')).toBe(3); expect(service.countKeys('')).toBe(1); });
  it('getEnvironmentIndex returns levelIndex % 5', () => { expect(service.getEnvironmentIndex(0)).toBe(0); expect(service.getEnvironmentIndex(7)).toBe(2); });
  it('extractKeys returns up to 50 words', () => { expect(service.extractKeys('a b c').length).toBe(3); });
  it('validateKeyArrangement returns true for exact match', () => { expect(service.validateKeyArrangement(['a','b','c'], 'a b c')).toBe(true); expect(service.validateKeyArrangement(['a','c','b'], 'a b c')).toBe(false); });
});
