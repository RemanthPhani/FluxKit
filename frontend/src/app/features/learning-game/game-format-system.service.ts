import { Injectable, Type } from '@angular/core';
import { GAME_FORMAT_REGISTRY } from './game-format.registry';
import type { GameFormat } from './game-format.model';

@Injectable({ providedIn: 'root' })
export class GameFormatSystemService {
  resolve(formatId: string): Type<GameFormat> {
    const component = GAME_FORMAT_REGISTRY[formatId];
    if (!component) {
      throw new Error(`Unknown game format: "${formatId}". Known formats: ${Object.keys(GAME_FORMAT_REGISTRY).join(', ')}`);
    }
    return component;
  }
}
