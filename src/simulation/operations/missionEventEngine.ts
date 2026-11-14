/**
 * SECTOR 17 — Mission Event Engine
 * Coordinates simulation time advancement with deterministic event dispatch,
 * execution recording, error containment, and duplicate execution guards.
 *
 * Designed to be extensible for future space mission phases:
 * - Comm window openings/closings
 * - Trajectory correction maneuvers
 * - Propulsion orbital insertion burns
 * - Power / thermal anomalies
 * - Scientific scans and surface rover milestones
 */

import { TimeController } from './timeController';
import { EventScheduler } from './eventScheduler';
import type {
  MissionEvent,
  EventScheduleInput,
  EventExecutionResult,
  MissionEventHandler,
  MissionExecutionContext,
  TimeStepExecutionReport,
} from '../types';

export interface AdvanceAndProcessOptions {
  /** If true, advances time and executes due events even if simulation is paused */
  forceWhilePaused?: boolean;
}

/**
 * Deterministic Mission Operations Event Engine
 */
export class MissionEventEngine {
  private timeController: TimeController;
  private scheduler: EventScheduler;
  private handlers: Map<string, MissionEventHandler> = new Map();
  private executionHistory: EventExecutionResult[] = [];

  constructor(epochTimestampSeconds?: number, startRunning: boolean = true) {
    this.timeController = new TimeController(epochTimestampSeconds, startRunning);
    this.scheduler = new EventScheduler();
  }

  // Time & Clock Delegation
  public getTimeController(): TimeController {
    return this.timeController;
  }

  public getScheduler(): EventScheduler {
    return this.scheduler;
  }

  public getMETSeconds(): number {
    return this.timeController.getMETSeconds();
  }

  public getFormattedMET(): string {
    return this.timeController.getFormattedMET();
  }

  public isPaused(): boolean {
    return this.timeController.isPaused();
  }

  public isRunning(): boolean {
    return this.timeController.isRunning();
  }

  public pause(): void {
    this.timeController.pause();
  }

  public resume(): void {
    this.timeController.resume();
  }

  public reset(): void {
    this.timeController.reset();
    this.scheduler.clear();
    this.executionHistory = [];
  }

  // Handler Registration
  /**
   * Registers a callback handler for a specific event type.
   *
   * @param eventType Event type string identifier
   * @param handler MissionEventHandler callback
   */
  public registerHandler<T = unknown, R = unknown>(
    eventType: string,
    handler: MissionEventHandler<T, R>
  ): void {
    if (!eventType || typeof eventType !== 'string' || eventType.trim().length === 0) {
      throw new TypeError('MissionEventEngine.registerHandler: Event type must be a non-empty string.');
    }
    if (typeof handler !== 'function') {
      throw new TypeError('MissionEventEngine.registerHandler: Handler must be a function.');
    }
    this.handlers.set(eventType.trim(), handler as MissionEventHandler);
  }

  /**
   * Unregisters a handler for a specific event type.
   */
  public unregisterHandler(eventType: string): boolean {
    return this.handlers.delete(eventType.trim());
  }

  /**
   * Schedules a new mission event.
   */
  public scheduleEvent<T = unknown>(input: EventScheduleInput<T>): MissionEvent<T> {
    return this.scheduler.schedule(input, this.getMETSeconds());
  }

  /**
   * Cancels a pending mission event.
   */
  public cancelEvent(eventId: string): boolean {
    return this.scheduler.cancel(eventId);
  }

  /**
   * Returns the complete execution history log.
   */
  public getExecutionHistory(): ReadonlyArray<EventExecutionResult> {
    return [...this.executionHistory];
  }

  /**
   * Advances simulation time by durationSeconds and executes all events due during the interval.
   *
   * Execution Flow:
   * 1. Checks pause state. If paused and forceWhilePaused is false, returns early without advancing.
   * 2. Calculates target MET.
   * 3. Extracts all due events with scheduledTime <= targetMET, sorted deterministically:
   *    (time ascending -> priority descending -> sequence ascending -> id ascending).
   * 4. Advances simulation clock to targetMET.
   * 5. For each due event:
   *    - Guards against double-execution or cancelled status.
   *    - Invokes registered handler inside error-containment boundary.
   *    - Records result in execution history.
   * 6. Returns a comprehensive TimeStepExecutionReport.
   *
   * @param durationSeconds Seconds to advance
   * @param options AdvanceAndProcessOptions
   * @returns TimeStepExecutionReport
   */
  public advanceAndProcess(
    durationSeconds: number,
    options: AdvanceAndProcessOptions = {}
  ): TimeStepExecutionReport {
    const previousTimeSeconds = this.getMETSeconds();

    // Check pause condition
    if (this.isPaused() && !options.forceWhilePaused) {
      return {
        previousTimeSeconds,
        currentTimeSeconds: previousTimeSeconds,
        timeAdvancedSeconds: 0,
        eventsProcessedCount: 0,
        executedEvents: [],
        failedEvents: [],
        skippedEvents: [],
        isPaused: true,
      };
    }

    const timeStep = this.timeController.advance(durationSeconds, options);
    const currentTimeSeconds = timeStep.currentMETSeconds;

    // Extract all due events up to the new simulation time
    const dueEvents = this.scheduler.extractDueEvents(currentTimeSeconds);

    const executedEvents: EventExecutionResult[] = [];
    const failedEvents: EventExecutionResult[] = [];
    const skippedEvents: EventExecutionResult[] = [];

    const context: MissionExecutionContext = {
      metSeconds: currentTimeSeconds,
      currentTimestampSeconds: this.timeController.getClockState().currentTimestampSeconds,
      stepCount: this.timeController.getClockState().stepCount,
    };

    for (const event of dueEvents) {
      // Guard: Cancelled events must not execute
      if (event.status === 'CANCELLED') {
        const skippedResult: EventExecutionResult = {
          eventId: event.id,
          eventType: event.type,
          scheduledTimeSeconds: event.scheduledTimeSeconds,
          executedAtSeconds: currentTimeSeconds,
          status: 'SKIPPED',
          success: false,
          payload: event.payload,
          error: 'Event was cancelled prior to execution.',
        };
        skippedEvents.push(skippedResult);
        this.executionHistory.push(skippedResult);
        continue;
      }

      // Guard: Prevent duplicate execution
      if (event.status === 'EXECUTED') {
        continue;
      }

      const handler = this.handlers.get(event.type);

      try {
        let handlerResult: unknown = undefined;
        if (handler) {
          handlerResult = handler(event, context);
        }

        event.status = 'EXECUTED';
        const successResult: EventExecutionResult = {
          eventId: event.id,
          eventType: event.type,
          scheduledTimeSeconds: event.scheduledTimeSeconds,
          executedAtSeconds: currentTimeSeconds,
          status: 'EXECUTED',
          success: true,
          payload: event.payload,
          result: handlerResult,
        };
        executedEvents.push(successResult);
        this.executionHistory.push(successResult);
      } catch (err) {
        // Error containment: One failing handler must never corrupt the scheduler
        event.status = 'FAILED';
        const failureResult: EventExecutionResult = {
          eventId: event.id,
          eventType: event.type,
          scheduledTimeSeconds: event.scheduledTimeSeconds,
          executedAtSeconds: currentTimeSeconds,
          status: 'FAILED',
          success: false,
          payload: event.payload,
          error: err instanceof Error ? err.message : String(err),
        };
        failedEvents.push(failureResult);
        this.executionHistory.push(failureResult);
      }
    }

    return {
      previousTimeSeconds,
      currentTimeSeconds,
      timeAdvancedSeconds: timeStep.advancedSeconds,
      eventsProcessedCount: executedEvents.length + failedEvents.length,
      executedEvents,
      failedEvents,
      skippedEvents,
      isPaused: this.isPaused(),
    };
  }

  public advanceMinutes(minutes: number, options: AdvanceAndProcessOptions = {}): TimeStepExecutionReport {
    return this.advanceAndProcess(minutes * 60, options);
  }

  public advanceHours(hours: number, options: AdvanceAndProcessOptions = {}): TimeStepExecutionReport {
    return this.advanceAndProcess(hours * 3600, options);
  }

  public advanceDays(days: number, options: AdvanceAndProcessOptions = {}): TimeStepExecutionReport {
    return this.advanceAndProcess(days * 86400, options);
  }
}
