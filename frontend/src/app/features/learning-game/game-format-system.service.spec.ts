import { TestBed } from '@angular/core/testing';
import { AntivirusQuestComponent } from './antivirus-quest/antivirus-quest.component';
import { GAME_FORMAT_REGISTRY } from './game-format.registry';
import { GameFormatSystemService } from './game-format-system.service';

describe('GameFormatSystemService', () => {
  let service: GameFormatSystemService;

  beforeEach(() => { TestBed.configureTestingModule({}); service = TestBed.inject(GameFormatSystemService); });
  afterEach(() => { TestBed.resetTestingModule(); });

  it("returns AntivirusQuestComponent for 'antivirus-quest'", () => { expect(service.resolve('antivirus-quest')).toBe(AntivirusQuestComponent); });
  it('returns a value strictly equal to the registry entry', () => { expect(service.resolve('antivirus-quest')).toBe(GAME_FORMAT_REGISTRY['antivirus-quest']); });
  it('throws for unknown format', () => { expect(() => service.resolve('unknown')).toThrow(/unknown/i); });
  it('error message contains the unknown format id', () => { expect(() => service.resolve('no-such-format')).toThrow('no-such-format'); });
  it('error message lists known formats', () => { expect(() => service.resolve('bad-format')).toThrow('antivirus-quest'); });
});
