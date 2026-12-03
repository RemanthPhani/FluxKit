import { TestBed } from '@angular/core/testing';
import { EventBusService } from './event-bus.service';

function setupService(): EventBusService {
  TestBed.configureTestingModule({ providers: [EventBusService] });
  return TestBed.inject(EventBusService);
}

describe('EventBusService', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('emit() and on()', () => {
    it('delivers payload to subscriber on same channel', () => {
      const service = setupService();
      const received: string[] = [];
      service.on('OnLevelComplete').subscribe((p) => received.push(p));
      service.emit('OnLevelComplete', 'test-payload');
      expect(received).toEqual(['test-payload']);
    });

    it('delivers empty-string payload correctly', () => {
      const service = setupService();
      const received: string[] = [];
      service.on('OnZombieKilled').subscribe((p) => received.push(p));
      service.emit('OnZombieKilled', '');
      expect(received).toEqual(['']);
    });

    it('does not deliver to subscribers on a different channel', () => {
      const service = setupService();
      const channelA: string[] = [];
      const channelB: string[] = [];
      service.on('ChannelA').subscribe((p) => channelA.push(p));
      service.on('ChannelB').subscribe((p) => channelB.push(p));
      service.emit('ChannelA', 'hello');
      expect(channelA).toEqual(['hello']);
      expect(channelB).toEqual([]);
    });
  });

  describe('service isolation', () => {
    it('is a singleton — same instance injected twice', () => {
      const service = setupService();
      const second = TestBed.inject(EventBusService);
      expect(service).toBe(second);
    });
  });
});
