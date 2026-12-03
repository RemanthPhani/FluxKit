import { Injectable, OnDestroy, inject } from '@angular/core';
import { EventBusService } from '../../../core/services/event-bus.service';

/**
 * UnityBridgeService
 *
 * Manages two-way communication between Angular and Unity WebGL.
 * Requirements: 8.10
 */
@Injectable()
export class UnityBridgeService implements OnDestroy {
  private readonly eventBus = inject(EventBusService);

  init(): void {
    (window as Window & { onUnityEvent?: (data: string) => void })['onUnityEvent'] =
      (data: string): void => {
        const colonIndex = data.indexOf(':');
        const eventName = colonIndex === -1 ? data : data.substring(0, colonIndex);
        const payload = colonIndex === -1 ? '' : data.substring(colonIndex + 1);
        this.eventBus.emit(eventName, payload);
      };
  }

  sendToUnity(gameObjectName: string, methodName: string, value: string): void {
    (window as Window & { unityInstance?: { SendMessage: (go: string, method: string, val: string) => void } })
      .unityInstance?.SendMessage(gameObjectName, methodName, value);
  }

  destroy(): void {
    const win = window as Window & { onUnityEvent?: (data: string) => void };
    if ('onUnityEvent' in win) delete win['onUnityEvent'];
  }

  ngOnDestroy(): void { this.destroy(); }
}
