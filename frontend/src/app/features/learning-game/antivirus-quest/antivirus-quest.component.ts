import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { take } from 'rxjs';
import type { Observable } from 'rxjs';

import { EventBusService } from '../../../core/services/event-bus.service';
import { UnityBridgeService } from '../../../modules/engine/unity-bridge';
import type { UnityBridgeConfig } from '../../../modules/engine/unity-bridge';
import { ManRunningComponent } from '../../../modules/character/man-running';
import { ShootingComponent } from '../../../modules/combat/shooting';
import { ZombieRunningComponent } from '../../../modules/character/zombie-running';
import { ZombieScreamingComponent } from '../../../modules/character/zombie-screaming';
import { IngredientPickerComponent } from '../../../modules/interaction/ingredient-picker';
import type { MovementDirection } from '../../../modules/character/man-running';
import type { HitEvent } from '../../../modules/combat/shooting';
import type { DangerLevelChangedEvent } from '../../../modules/character/zombie-running';
import type { Ingredient } from '../../../modules/interaction/ingredient-picker';
import { environment } from '../../../../environments/environment';
import type { GameFormat } from '../game-format.model';
import { AntivirusQuestService } from './antivirus-quest.service';
import { ThreeJsGameComponent } from './threejs-game.component';
import { LevelCompleteComponent } from './level-complete.component';
import { StoryIntroComponent } from './story-intro.component';

@Component({
  selector: 'fk-antivirus-quest',
  standalone: true,
  imports: [ThreeJsGameComponent, StoryIntroComponent, LevelCompleteComponent, ManRunningComponent, ShootingComponent, ZombieRunningComponent, ZombieScreamingComponent, IngredientPickerComponent],
  providers: [UnityBridgeService, AntivirusQuestService],
  templateUrl: './antivirus-quest.component.html',
  styleUrl: './antivirus-quest.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AntivirusQuestComponent implements GameFormat, AfterViewInit {
  @ViewChild(ThreeJsGameComponent) private gameRef?: ThreeJsGameComponent;
  private readonly unityBridgeService = inject(UnityBridgeService);
  private readonly eventBus = inject(EventBusService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly questService = inject(AntivirusQuestService);

  readonly score = this.questService.score$;
  readonly health = this.questService.health$;
  readonly keyCount = this.questService.keyCount$;
  readonly totalKeys = this.questService.totalKeys$;

  readonly showStoryIntro = signal(true);
  readonly showKeyInventory = signal(false);
  readonly showLevelComplete = signal(false);
  readonly showKeyPuzzle = signal(false);
  readonly showDemoPanel = signal(false);
  readonly currentKeyWord = signal('');
  readonly collectedWords = signal<string[]>([]);

  protected topicTitle = '';
  protected topicSummary = '';
  protected currentLevelIndex = 0;

  readonly movementDirection = signal<MovementDirection>({ forward: false, backward: false, left: false, right: false });
  readonly shotsFired = signal(0);
  readonly activeZombies = signal(0);
  initialZombieCount = 3;
  readonly isZombieScreaming = signal(false);

  get ingredientList(): Ingredient[] {
    const collected = this.collectedWords();
    const total = this.questService.totalKeys$();
    return Array.from({ length: total }, (_, i) => ({ index: i, word: collected[i] ?? '', collected: i < collected.length }));
  }

  onDirectionChanged(direction: MovementDirection): void { this.movementDirection.set(direction); }
  onPlayerFired(): void { this.shotsFired.update(n => n + 1); }
  onShotHit(_event: HitEvent): void { this.questService.addScore(1); }
  onShotMiss(): void { /* no-op */ }
  onDangerLevelChanged(_event: DangerLevelChangedEvent): void { /* tracking hook */ }
  onScreamComplete(): void { this.isZombieScreaming.set(false); }

  readonly unityConfig: UnityBridgeConfig = {
    buildPath: environment.unityBuildPath,
    canvasId: 'antivirus-quest-canvas',
    sceneDescription: 'Antivirus Quest — a first-person zombie-shooter level.',
    companyName: 'FluxKit',
    productName: 'Antivirus Quest',
    productVersion: '1.0',
  };

  private readonly levelCompleteSubject = new Subject<void>();
  readonly levelComplete$: Observable<void> = this.levelCompleteSubject.asObservable();

  initialize(topicTitle: string, topicSummary: string, levelIndex: number): void {
    this.topicTitle = topicTitle;
    this.topicSummary = topicSummary;
    this.currentLevelIndex = levelIndex;
    const keyCount = this.questService.countKeys(topicSummary);
    this.questService.initLevel(keyCount);
    this.collectedWords.set([]);
    this.showStoryIntro.set(true);
    this.showKeyInventory.set(false);
    this.showLevelComplete.set(false);
    this.showKeyPuzzle.set(false);
    this.initialZombieCount = 3 + levelIndex;
    this.activeZombies.set(this.initialZombieCount);
    this.isZombieScreaming.set(false);
    const environmentIndex = this.questService.getEnvironmentIndex(levelIndex);
    const keys = this.questService.extractKeys(topicSummary);
    this.unityBridgeService.sendToUnity('GameManager', 'InitLevel', JSON.stringify({ topicTitle, levelIndex, environmentIndex, keys, keyCount }));
  }

  onStoryIntroDismissed(): void { this.showStoryIntro.set(false); setTimeout(() => this.gameRef?.requestPointerLock(), 80); }
  onKeyCollected(word: string): void { this.questService.collectKey(); this.collectedWords.update((words) => [...words, word]); this.showKeyPuzzle.set(false); }
  onPassphraseSubmitted(passphrase: string): void { this.unityBridgeService.sendToUnity('GameManager', 'UnlockLevel', passphrase); }
  onLevelContinued(): void { this.levelCompleteSubject.next(); }

  ngAfterViewInit(): void {
    this.eventBus.on('OnZombieKilled').pipe(takeUntilDestroyed(this.destroyRef)).subscribe((payload) => {
      const points = parseInt(payload, 10);
      this.questService.addScore(isNaN(points) ? 1 : points);
      this.activeZombies.update(n => Math.max(0, n - 1));
      this.isZombieScreaming.set(true);
    });
    this.eventBus.on('OnKeyFound').pipe(takeUntilDestroyed(this.destroyRef)).subscribe((payload) => {
      this.currentKeyWord.set(payload);
      this.showKeyPuzzle.set(true);
    });
    this.eventBus.on('OnLevelComplete').pipe(take(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.showLevelComplete.set(true);
      if (document.pointerLockElement) document.exitPointerLock();
    });
    this.eventBus.on('OnPlayerDied').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.questService.takeDamage(this.questService.health$());
    });
  }

  getKeyWords(): string[] { return [...this.questService.extractKeys(this.topicSummary)]; }
  onDemoKeyFound(): void {
    if (this.questService.hasAllKeys()) return;
    const keys = this.questService.extractKeys(this.topicSummary);
    const word = keys[this.questService.keyCount$()] ?? 'word';
    this.currentKeyWord.set(word); this.showKeyPuzzle.set(true);
  }
  onDemoLevelComplete(): void { this.showDemoPanel.set(false); this.showLevelComplete.set(true); }
}
