/**
 * SECTOR 17 — Mission Event Scheduler
 * Manages deterministic chronological scheduling, priority ordering, cancellation,
 * and retrieval of mission operational events.
 */

import { DEFAULT_EVENT_PRIORITY } from '../constants';
import type { MissionEvent, EventScheduleInput } from '../types';

/**
 * Deterministic comparison function for sorting mission events:
 * 1. Scheduled Time (ascending: earlier events execute first)
 * 2. Priority (descending: higher priority number executes first at identical timestamp)
 * 3. Sequence Number (ascending: FIFO insertion order for identical priority)
 * 4. Event ID (alphabetical ascending: deterministic tie-breaker)
 */
export function compareEvents(a: MissionEvent, b: MissionEvent): number {
  if (a.scheduledTimeSeconds !== b.scheduledTimeSeconds) {
    return a.scheduledTimeSeconds - b.scheduledTimeSeconds;
  }
  if (a.priority !== b.priority) {
    return b.priority - a.priority; // higher priority first
  }
  if (a.sequenceNumber !== b.sequenceNumber) {
    return a.sequenceNumber - b.sequenceNumber;
  }
  return a.id.localeCompare(b.id);
}

/**
 * Deep clones or freezes payload to prevent unexpected external mutation
 */
function protectPayload<T>(payload: T): T {
  if (payload === undefined || payload === null) {
    return payload;
  }
  if (typeof payload === 'object') {
    return Object.freeze({ ...payload });
  }
  return payload;
}

/**
 * Deterministic Event Scheduler
 */
export class EventScheduler {
  private events: Map<string, MissionEvent> = new Map();
  private sequenceCounter: number = 0;

  /**
   * Schedules a new event for a future or current simulation time.
   *
   * @param input EventScheduleInput
   * @param currentMETSeconds Current mission elapsed time in seconds
   * @returns Newly scheduled MissionEvent
   *
   * @throws TypeError if parameters are non-finite or invalid
   * @throws RangeError if scheduledTimeSeconds is strictly in the past relative to currentMETSeconds
   * @throws Error if an event with the same ID is already scheduled
   */
  public schedule<T = unknown>(input: EventScheduleInput<T>, currentMETSeconds: number = 0): MissionEvent<T> {
    if (!input || typeof input !== 'object') {
      throw new TypeError('EventScheduler.schedule: Input must be an object.');
    }
    if (!input.id || typeof input.id !== 'string' || input.id.trim().length === 0) {
      throw new TypeError('EventScheduler.schedule: Event ID must be a non-empty string.');
    }
    if (!input.type || typeof input.type !== 'string' || input.type.trim().length === 0) {
      throw new TypeError('EventScheduler.schedule: Event type must be a non-empty string.');
    }
    if (typeof input.scheduledTimeSeconds !== 'number' || !Number.isFinite(input.scheduledTimeSeconds)) {
      throw new TypeError(
        `EventScheduler.schedule: Scheduled time must be a finite number. Received: ${input.scheduledTimeSeconds}`
      );
    }
    if (typeof currentMETSeconds !== 'number' || !Number.isFinite(currentMETSeconds)) {
      throw new TypeError(
        `EventScheduler.schedule: Current MET must be a finite number. Received: ${currentMETSeconds}`
      );
    }
    if (input.scheduledTimeSeconds < currentMETSeconds) {
      throw new RangeError(
        `EventScheduler.schedule: Cannot schedule event '${input.id}' in the past. Scheduled time: ${input.scheduledTimeSeconds} s, Current MET: ${currentMETSeconds} s.`
      );
    }
    if (this.events.has(input.id)) {
      throw new Error(
        `EventScheduler.schedule: Duplicate event ID '${input.id}'. An event with this ID is already registered in the scheduler.`
      );
    }

    const priority = input.priority !== undefined ? input.priority : DEFAULT_EVENT_PRIORITY;
    if (typeof priority !== 'number' || !Number.isFinite(priority)) {
      throw new TypeError(
        `EventScheduler.schedule: Event priority must be a finite number. Received: ${priority}`
      );
    }

    this.sequenceCounter += 1;

    const event: MissionEvent<T> = {
      id: input.id.trim(),
      type: input.type.trim(),
      scheduledTimeSeconds: input.scheduledTimeSeconds,
      payload: protectPayload(input.payload as T),
      priority,
      sequenceNumber: this.sequenceCounter,
      status: 'PENDING',
      createdAtSeconds: currentMETSeconds,
    };

    this.events.set(event.id, event as MissionEvent);
    return event;
  }

  /**
   * Cancels a pending event.
   *
   * @param eventId Unique ID of the event to cancel
   * @returns true if event was found and cancelled, false if not found or already executed/cancelled
   */
  public cancel(eventId: string): boolean {
    const event = this.events.get(eventId);
    if (!event) {
      return false;
    }
    if (event.status !== 'PENDING') {
      return false;
    }
    event.status = 'CANCELLED';
    return true;
  }

  /**
   * Retrieves an event by its ID.
   */
  public getEvent(eventId: string): MissionEvent | undefined {
    const event = this.events.get(eventId);
    return event ? { ...event } : undefined;
  }

  /**
   * Returns all scheduled events (pending, executed, cancelled, failed).
   */
  public getAllEvents(): MissionEvent[] {
    return Array.from(this.events.values())
      .map((e) => ({ ...e }))
      .sort(compareEvents);
  }

  /**
   * Returns all events that are currently pending.
   */
  public getPendingEvents(): MissionEvent[] {
    return Array.from(this.events.values())
      .filter((e) => e.status === 'PENDING')
      .map((e) => ({ ...e }))
      .sort(compareEvents);
  }

  /**
   * Retrieves and removes all pending events that are due on or before targetMETSeconds,
   * sorted deterministically.
   *
   * @param targetMETSeconds Upper time bound in MET seconds
   * @returns Array of due events in deterministic execution order
   */
  public extractDueEvents(targetMETSeconds: number): MissionEvent[] {
    if (typeof targetMETSeconds !== 'number' || !Number.isFinite(targetMETSeconds)) {
      throw new TypeError(
        `EventScheduler.extractDueEvents: Target MET must be a finite number. Received: ${targetMETSeconds}`
      );
    }

    const dueEvents: MissionEvent[] = [];
    for (const event of this.events.values()) {
      if (event.status === 'PENDING' && event.scheduledTimeSeconds <= targetMETSeconds) {
        dueEvents.push(event);
      }
    }

    return dueEvents.sort(compareEvents);
  }

  /**
   * Returns the count of pending events.
   */
  public getPendingCount(): number {
    let count = 0;
    for (const event of this.events.values()) {
      if (event.status === 'PENDING') {
        count++;
      }
    }
    return count;
  }

  /**
   * Resets the scheduler, removing all events and resetting sequence numbers.
   */
  public clear(): void {
    this.events.clear();
    this.sequenceCounter = 0;
  }
}
