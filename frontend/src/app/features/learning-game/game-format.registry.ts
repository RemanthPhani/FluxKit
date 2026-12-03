import type { Type } from '@angular/core';
import { AntivirusQuestComponent } from './antivirus-quest/antivirus-quest.component';
import type { GameFormat } from './game-format.model';

export const GAME_FORMAT_REGISTRY: Readonly<Record<string, Type<GameFormat>>> = {
  'antivirus-quest': AntivirusQuestComponent,
};
