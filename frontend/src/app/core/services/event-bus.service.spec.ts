import { TestBed } from '@angular/core/testing';
import { EventBusService } from './event-bus.service';

describe('EventBusService', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('delivers emitted payload to subscriber on the same channel', () => {
    TestBed.configureTestingModule({ providers: [EventBusService] });
    const service = TestBed.inject(EventBusService);
    const received: string[] = [];
    service.on('OnLevelComplete').subscribe((p) => received.push(p));
    service.emit('OnLevelComplete', 'test-payload');
    expect(received).toEqual(['test-payload']);
  });

  it('does not deliver to subscribers on a different channel', () => {
    TestBed.configureTestingModule({ providers: [EventBusService] });
    const service = TestBed.inject(EventBusService);
    const channelA: string[] = [];
    const channelB: string[] = [];
    service.on('ChannelA').subscribe((p) => channelA.push(p));
    service.on('ChannelB').subscribe((p) => channelB.push(p));
    service.emit('ChannelA', 'hello');
    expect(channelA).toEqual(['hello']);
    expect(channelB).toEqual([]);
  });
});
