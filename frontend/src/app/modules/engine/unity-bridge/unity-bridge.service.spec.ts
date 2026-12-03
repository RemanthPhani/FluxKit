import { TestBed } from '@angular/core/testing';
import { EventBusService } from '../../../core/services/event-bus.service';
import { UnityBridgeService } from './unity-bridge.service';

type TestWindow = Window & typeof globalThis & { onUnityEvent?: (data: string) => void; unityInstance?: { SendMessage: jest.Mock } | undefined };
function win(): TestWindow { return window as TestWindow; }

describe('UnityBridgeService', () => {
  let service: UnityBridgeService;
  let eventBus: EventBusService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [UnityBridgeService] });
    service = TestBed.inject(UnityBridgeService);
    eventBus = TestBed.inject(EventBusService);
  });
  afterEach(() => { service.destroy(); delete win().unityInstance; TestBed.resetTestingModule(); });

  it('registers window["onUnityEvent"] after init()', () => {
    service.init();
    expect(typeof win()['onUnityEvent']).toBe('function');
  });

  it('dispatches bare event name with empty payload', () => {
    const emitSpy = jest.spyOn(eventBus, 'emit');
    service.init();
    win()['onUnityEvent']!('OnLevelComplete');
    expect(emitSpy).toHaveBeenCalledWith('OnLevelComplete', '');
  });

  it('splits on first colon: event name before, payload after', () => {
    const emitSpy = jest.spyOn(eventBus, 'emit');
    service.init();
    win()['onUnityEvent']!('OnZombieKilled:5');
    expect(emitSpy).toHaveBeenCalledWith('OnZombieKilled', '5');
  });

  it('removes window["onUnityEvent"] after ngOnDestroy()', () => {
    service.init();
    service.ngOnDestroy();
    expect('onUnityEvent' in window).toBe(false);
  });

  it('calls SendMessage with correct arguments', () => {
    const sendMessageMock = jest.fn();
    win().unityInstance = { SendMessage: sendMessageMock };
    service.sendToUnity('GameManager', 'OnPlayerReady', 'true');
    expect(sendMessageMock).toHaveBeenCalledWith('GameManager', 'OnPlayerReady', 'true');
  });

  it('does not throw when window.unityInstance is undefined', () => {
    win().unityInstance = undefined;
    expect(() => service.sendToUnity('GameManager', 'OnPlayerReady', '')).not.toThrow();
  });
});
