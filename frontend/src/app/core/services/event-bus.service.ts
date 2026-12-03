import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

/**
 * EventBusService
 *
 * A singleton pub/sub bus used to route Unity WebGL messages to Angular
 * feature components.
 */
@Injectable({ providedIn: 'root' })
export class EventBusService {
  private readonly channels = new Map<string, Subject<string>>();

  emit(eventName: string, payload: string): void {
    this.getOrCreate(eventName).next(payload);
  }

  on(eventName: string): Observable<string> {
    return this.getOrCreate(eventName).asObservable();
  }

  private getOrCreate(eventName: string): Subject<string> {
    let subject = this.channels.get(eventName);
    if (!subject) {
      subject = new Subject<string>();
      this.channels.set(eventName, subject);
    }
    return subject;
  }
}
