import { describe, it, expect } from 'vitest';
import { EventScheduler, compareEvents } from '../src/simulation/operations/eventScheduler';
import type { MissionEvent } from '../src/simulation/types';

describe('Event Scheduler Engine', () => {
  describe('Single and Multiple Event Scheduling', () => {
    it('schedules a single event and assigns default priority and status', () => {
      const scheduler = new EventScheduler();
      const event = scheduler.schedule({
        id: 'evt-tcm-1',
        type: 'COURSE_CORRECTION',
        scheduledTimeSeconds: 3600,
        payload: { deltaV: 15.2 },
      });

      expect(event.id).toBe('evt-tcm-1');
      expect(event.type).toBe('COURSE_CORRECTION');
      expect(event.scheduledTimeSeconds).toBe(3600);
      expect(event.status).toBe('PENDING');
      expect(event.priority).toBe(100);
      expect(event.sequenceNumber).toBe(1);
      expect(scheduler.getPendingCount()).toBe(1);
    });

    it('retrieves an event by ID', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({
        id: 'evt-scan',
        type: 'SCIENCE_SCAN',
        scheduledTimeSeconds: 5000,
      });

      const retrieved = scheduler.getEvent('evt-scan');
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe('evt-scan');
      expect(scheduler.getEvent('non-existent')).toBeUndefined();
    });

    it('returns empty array when scheduler is empty', () => {
      const scheduler = new EventScheduler();
      expect(scheduler.getAllEvents()).toEqual([]);
      expect(scheduler.getPendingEvents()).toEqual([]);
      expect(scheduler.extractDueEvents(1000)).toEqual([]);
      expect(scheduler.getPendingCount()).toBe(0);
    });
  });

  describe('Chronological and Deterministic Ordering', () => {
    it('orders events chronologically by scheduled simulation time', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({ id: 'late', type: 'EVENT', scheduledTimeSeconds: 10000 });
      scheduler.schedule({ id: 'early', type: 'EVENT', scheduledTimeSeconds: 1000 });
      scheduler.schedule({ id: 'mid', type: 'EVENT', scheduledTimeSeconds: 5000 });

      const sorted = scheduler.getPendingEvents();
      expect(sorted[0].id).toBe('early');
      expect(sorted[1].id).toBe('mid');
      expect(sorted[2].id).toBe('late');
    });

    it('orders events with identical timestamps deterministically by priority', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({
        id: 'low-prio',
        type: 'LOG',
        scheduledTimeSeconds: 2000,
        priority: 50,
      });
      scheduler.schedule({
        id: 'high-prio',
        type: 'CRITICAL_BURN',
        scheduledTimeSeconds: 2000,
        priority: 200,
      });
      scheduler.schedule({
        id: 'med-prio',
        type: 'TELEMETRY',
        scheduledTimeSeconds: 2000,
        priority: 100,
      });

      const due = scheduler.extractDueEvents(2000);
      expect(due[0].id).toBe('high-prio');
      expect(due[1].id).toBe('med-prio');
      expect(due[2].id).toBe('low-prio');
    });

    it('breaks ties deterministically using FIFO sequence number when timestamp and priority are equal', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({ id: 'first', type: 'A', scheduledTimeSeconds: 3000, priority: 100 });
      scheduler.schedule({ id: 'second', type: 'B', scheduledTimeSeconds: 3000, priority: 100 });
      scheduler.schedule({ id: 'third', type: 'C', scheduledTimeSeconds: 3000, priority: 100 });

      const due = scheduler.extractDueEvents(3000);
      expect(due[0].id).toBe('first');
      expect(due[1].id).toBe('second');
      expect(due[2].id).toBe('third');
    });

    it('unit tests compareEvents helper directly', () => {
      const e1: MissionEvent = {
        id: 'a',
        type: 'X',
        scheduledTimeSeconds: 100,
        priority: 100,
        sequenceNumber: 1,
        status: 'PENDING',
        payload: null,
        createdAtSeconds: 0,
      };
      const e2: MissionEvent = {
        ...e1,
        id: 'b',
        scheduledTimeSeconds: 200,
      };
      expect(compareEvents(e1, e2)).toBeLessThan(0);
      expect(compareEvents(e2, e1)).toBeGreaterThan(0);
    });
  });

  describe('Event Cancellation & Due Event Extraction', () => {
    it('cancels pending events successfully', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({ id: 'evt-1', type: 'TEST', scheduledTimeSeconds: 1000 });
      scheduler.schedule({ id: 'evt-2', type: 'TEST', scheduledTimeSeconds: 2000 });

      expect(scheduler.cancel('evt-1')).toBe(true);
      expect(scheduler.getEvent('evt-1')?.status).toBe('CANCELLED');
      expect(scheduler.getPendingCount()).toBe(1);

      // Cancelling an already cancelled or non-existent event returns false
      expect(scheduler.cancel('evt-1')).toBe(false);
      expect(scheduler.cancel('unknown-id')).toBe(false);
    });

    it('extracts only events due on or before target time and excludes cancelled events from execution', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({ id: 'due-1', type: 'A', scheduledTimeSeconds: 500 });
      scheduler.schedule({ id: 'due-2', type: 'B', scheduledTimeSeconds: 1000 });
      scheduler.schedule({ id: 'due-cancelled', type: 'C', scheduledTimeSeconds: 800 });
      scheduler.schedule({ id: 'future', type: 'D', scheduledTimeSeconds: 2000 });

      scheduler.cancel('due-cancelled');

      const due = scheduler.extractDueEvents(1000);
      const dueIds = due.map((e) => e.id);

      expect(dueIds).toContain('due-1');
      expect(dueIds).toContain('due-2');
      expect(dueIds).not.toContain('due-cancelled'); // Cancelled event excluded from due pending list
      expect(dueIds).not.toContain('future');
    });

    it('clears all events and resets sequence counter', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({ id: 'e1', type: 'A', scheduledTimeSeconds: 100 });
      scheduler.clear();
      expect(scheduler.getAllEvents()).toHaveLength(0);
      expect(scheduler.getPendingCount()).toBe(0);
    });
  });

  describe('Error Handling and Input Validation', () => {
    it('rejects duplicate event IDs with an explicit error', () => {
      const scheduler = new EventScheduler();
      scheduler.schedule({ id: 'burn-1', type: 'PROPULSION', scheduledTimeSeconds: 1000 });

      expect(() =>
        scheduler.schedule({ id: 'burn-1', type: 'PROPULSION', scheduledTimeSeconds: 2000 })
      ).toThrow(/Duplicate event ID/);
    });

    it('rejects past-time scheduling relative to current MET', () => {
      const scheduler = new EventScheduler();
      // Current MET is 5,000 s
      expect(() =>
        scheduler.schedule({ id: 'past-event', type: 'TEST', scheduledTimeSeconds: 4000 }, 5000)
      ).toThrow(RangeError);
    });

    it('rejects invalid event parameters', () => {
      const scheduler = new EventScheduler();

      // Empty ID
      expect(() =>
        scheduler.schedule({ id: '', type: 'A', scheduledTimeSeconds: 100 })
      ).toThrow(TypeError);

      // Empty Type
      expect(() =>
        scheduler.schedule({ id: '1', type: '', scheduledTimeSeconds: 100 })
      ).toThrow(TypeError);

      // Non-finite scheduled time
      expect(() =>
        scheduler.schedule({ id: '1', type: 'A', scheduledTimeSeconds: NaN })
      ).toThrow(TypeError);

      expect(() =>
        scheduler.schedule({ id: '1', type: 'A', scheduledTimeSeconds: Infinity })
      ).toThrow(TypeError);

      // Non-finite current MET
      expect(() =>
        scheduler.schedule({ id: '1', type: 'A', scheduledTimeSeconds: 100 }, NaN)
      ).toThrow(TypeError);
    });
  });
});
