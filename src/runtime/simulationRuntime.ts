/**
 * SECTOR 17 — Authoritative Simulation Runtime
 * Central orchestrator connecting FlightComputer, CommunicationManager,
 * ScienceProcessingManager, MissionDecisionManager, and MissionEventEngine
 * to the React presentation tier.
 */

import { FlightComputer } from '../simulation/flightSoftware/flightComputer';
import { CommunicationManager } from '../simulation/communications/communicationManager';
import { ScienceProcessingManager } from '../simulation/science/scienceProcessingManager';
import { MissionDecisionManager } from '../simulation/missionDecision/missionDecisionManager';
import { MissionEventEngine } from '../simulation/operations/missionEventEngine';
import { calculatePowerBudget } from '../simulation/engineering/powerBudget';
import { calculateThermalEquilibrium } from '../simulation/engineering/thermalModel';
import { calculateOneWayLightTime } from '../simulation/communications/signalPropagation';
import { ASTRONOMICAL_UNIT_METRES } from '../simulation/constants';
import { CampaignManager } from '../campaign/campaignManager';
import { NavigationManager } from '../simulation/navigation/navigationManager';
import { SurfaceMissionManager } from '../simulation/surface/surfaceMissionManager';
import type {
  ManeuverExecutionResult,
  ManeuverValidationReport,
} from '../simulation/navigation/types';
import type {
  SurfaceInstrumentId,
  RoverOperatingMode,
  TraverseExecutionResult,
  ScienceAcquisitionResult,
} from '../simulation/surface';
import type { PropulsionSubsystem } from '../simulation/flightSoftware/subsystemManager';
import type { FlightComputerStepReport } from '../simulation/flightSoftware/types';
import type {
  PowerBudgetInput,
  PowerBudgetResult,
  ThermalModelInput,
  ThermalModelResult,
  EventExecutionResult,
} from '../simulation/types';
import type {
  DecisionOption,
  DecisionRecord,
  DecisionExecutionResult,
} from '../simulation/missionDecision/types';
import type {
  ReasonLevel2Product,
  MaspexLevel2Product,
  ScienceProductLevel2,
  ScienceAnomalyReport,
} from '../simulation/science/types';
import type {
  RuntimeLifecycleState,
  SimulationSnapshot,
  SimulationRuntimeConfig,
  RuntimeStartOptions,
  DecisionEvaluationReport,
  RuntimeCommandInterface,
  AuthoritativeRuntimeSnapshot,
} from './types';

export class SimulationRuntime implements RuntimeCommandInterface {
  private static activeInstances: Map<string, SimulationRuntime> = new Map();

  private readonly campaignId: string;
  private lifecycle: RuntimeLifecycleState = 'INITIALIZING';
  private flightComputer: FlightComputer;
  private commManager: CommunicationManager;
  private scienceManager: ScienceProcessingManager;
  private decisionManager: MissionDecisionManager;
  private eventEngine: MissionEventEngine;
  private campaignManager!: CampaignManager;
  private navManager: NavigationManager;
  private surfaceManager: SurfaceMissionManager;

  private propellantCapacityKg: number;
  private powerConfig: PowerBudgetInput;
  private thermalConfig: ThermalModelInput;

  private currentSnapshot: SimulationSnapshot;
  private listeners: Set<() => void> = new Set();
  private tickerInterval?: any;
  private isStepping: boolean = false;
  private lastError?: string;
  private lastStartOptions?: RuntimeStartOptions;

  constructor(campaignId: string = 'default-campaign', config: SimulationRuntimeConfig = {}) {
    if (!campaignId || typeof campaignId !== 'string' || campaignId.trim().length === 0) {
      throw new TypeError('SimulationRuntime: campaignId must be a non-empty string.');
    }
    this.campaignId = campaignId.trim();

    // Single-instance protection per campaign
    const existing = SimulationRuntime.activeInstances.get(this.campaignId);
    if (existing && existing.lifecycle !== 'COMPLETED' && existing.lifecycle !== 'FAILED') {
      throw new Error(
        `SimulationRuntime: An active simulation instance already exists for campaign '${this.campaignId}'. Dispose it before creating a new instance.`
      );
    }

    // Default configuration budgets
    this.propellantCapacityKg = config.propellantCapacityKg ?? 2450.0;
    const initialPropellantKg = config.initialPropellantKg ?? this.propellantCapacityKg;

    // 1. Initialize core simulation engines
    this.eventEngine = new MissionEventEngine(config.epochTimestampSeconds, true);
    this.commManager = new CommunicationManager({
      autoExecuteCommands: config.autoExecuteCommands ?? false,
      autoGenerateGroundAcks: config.autoGenerateGroundAcks ?? true,
      storageCapacityBytes: config.storageCapacityBytes,
    });
    this.scienceManager = new ScienceProcessingManager();
    this.decisionManager = new MissionDecisionManager();

    this.flightComputer = new FlightComputer({
      initialState: config.initialState ?? 'ACTIVE',
      initialPosition: config.initialPosition,
      epochTimestampSeconds: config.epochTimestampSeconds,
    });

    // 2. Wire subsystems and manager integrations
    this.flightComputer.attachEventEngine(this.eventEngine);
    this.flightComputer.attachCommunicationManager(this.commManager);
    this.flightComputer.attachScienceManager(this.scienceManager);
    this.flightComputer.attachDecisionManager(this.decisionManager);

    // Seed propulsion subsystem propellant state
    const propSub = this.flightComputer.getSubsystemManager().getSubsystem('PROPULSION') as PropulsionSubsystem;
    if (propSub && initialPropellantKg !== 2450.0) {
      const delta = 2450.0 - initialPropellantKg;
      if (delta > 0) {
        propSub.consumePropellant(delta);
      }
    }

    // Configure power & thermal budget defaults (Jupiter arrival distance ~5.2 AU)
    this.powerConfig = {
      distanceAu: 5.2,
      sources: [
        {
          type: 'solar',
          ratedPower1AuWatts: 3800,
        },
        {
          type: 'radioisotope',
          ratedPowerWatts: 250,
        },
      ],
      loads: [
        { id: 'load-bus', category: 'bus', powerWatts: 80 },
        { id: 'load-comm', category: 'communication', powerWatts: 60 },
        { id: 'load-inst', category: 'instruments', powerWatts: 100 },
        { id: 'load-thermal', category: 'thermal', powerWatts: 50 },
        { id: 'load-cdh', category: 'dataHandling', powerWatts: 30 },
      ],
      reserveThresholdPercent: 20,
      ...(config.powerConfig as any),
    };

    this.thermalConfig = {
      solarAbsorptivity: 0.20,
      projectedAreaM2: 8.0,
      surfaceEmissivity: 0.85,
      radiatingAreaM2: 1.5,
      distanceAu: 5.2,
      internalHeatDissipationWatts: 320,
      ...(config.thermalConfig as any),
    };

    // Initialize Campaign Progression Manager
    this.campaignManager = new CampaignManager({
      campaignId: this.campaignId,
      initialStageId: 'CAMPAIGN_INTRO',
    });
    this.campaignManager.attachRuntime(this);
    this.decisionManager.attachCampaignManager(this.campaignManager);

    // Initialize Navigation & Astrodynamics Manager
    this.navManager = new NavigationManager();
    this.navManager.attachFlightComputer(this.flightComputer);
    this.navManager.attachEventEngine(this.eventEngine);
    this.navManager.attachScienceManager(this.scienceManager);
    this.navManager.attachCommunicationManager(this.commManager);
    this.decisionManager.attachNavigationManager(this.navManager);

    // Initialize Surface Mission & Rover Manager
    this.surfaceManager = new SurfaceMissionManager();
    this.surfaceManager.attachFlightComputer(this.flightComputer);
    this.surfaceManager.attachEventEngine(this.eventEngine);
    this.surfaceManager.attachScienceManager(this.scienceManager);
    this.surfaceManager.attachCommunicationManager(this.commManager);
    this.surfaceManager.attachNavigationManager(this.navManager);

    // 3. Initial snapshot generation and registration (Fix C-02)
    try {
      this.lifecycle = 'READY';
      this.currentSnapshot = this.computeSnapshot();
      SimulationRuntime.activeInstances.set(this.campaignId, this);
    } catch (err) {
      SimulationRuntime.activeInstances.delete(this.campaignId);
      this.lifecycle = 'FAILED';
      throw err;
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Static Registry & Factory Methods                                          */
  /* -------------------------------------------------------------------------- */

  public static getOrCreate(
    campaignId: string = 'default-campaign',
    config?: SimulationRuntimeConfig
  ): SimulationRuntime {
    const existing = SimulationRuntime.activeInstances.get(campaignId);
    if (existing && existing.lifecycle !== 'COMPLETED' && existing.lifecycle !== 'FAILED') {
      return existing;
    }
    return new SimulationRuntime(campaignId, config);
  }

  public static getInstance(campaignId: string = 'default-campaign'): SimulationRuntime | undefined {
    return SimulationRuntime.activeInstances.get(campaignId);
  }

  public static resetAll(): void {
    for (const runtime of Array.from(SimulationRuntime.activeInstances.values())) {
      runtime.dispose();
    }
    SimulationRuntime.activeInstances.clear();
  }

  /* -------------------------------------------------------------------------- */
  /* Lifecycle & Simulation Time Control                                        */
  /* -------------------------------------------------------------------------- */

  public getLifecycle(): RuntimeLifecycleState {
    return this.lifecycle;
  }

  public getCampaignId(): string {
    return this.campaignId;
  }

  public getSnapshot(): Readonly<SimulationSnapshot> {
    return this.currentSnapshot;
  }

  public start(options?: RuntimeStartOptions): void {
    if (this.lifecycle === 'COMPLETED' || this.lifecycle === 'FAILED') {
      throw new Error(`Cannot start runtime in '${this.lifecycle}' state.`);
    }

    this.lastStartOptions = options ?? this.lastStartOptions;
    this.lifecycle = 'RUNNING';
    this.eventEngine.resume();

    // Prevent duplicate active stepping loops
    if (this.tickerInterval) {
      clearInterval(this.tickerInterval);
      this.tickerInterval = undefined;
    }

    if (options?.tickIntervalMs && options.tickIntervalMs > 0) {
      const stepSize = options.stepSizeSeconds && options.stepSizeSeconds > 0 ? options.stepSizeSeconds : 1.0;
      this.tickerInterval = setInterval(() => {
        if (this.lifecycle === 'RUNNING' && !this.isStepping) {
          this.advanceTime(stepSize).catch((err) => {
            this.lastError = err?.message ?? String(err);
            this.updateSnapshot();
          });
        }
      }, options.tickIntervalMs);
    }

    this.updateSnapshot();
  }

  public pause(): void {
    if (this.lifecycle === 'COMPLETED' || this.lifecycle === 'FAILED' || this.lifecycle === 'PAUSED') {
      return;
    }

    if (this.tickerInterval) {
      clearInterval(this.tickerInterval);
      this.tickerInterval = undefined;
    }

    this.lifecycle = 'PAUSED';
    this.eventEngine.pause();
    this.updateSnapshot();
  }

  public resume(): void {
    if (this.lifecycle !== 'PAUSED') {
      return;
    }

    this.lifecycle = 'RUNNING';
    this.eventEngine.resume();

    if (this.lastStartOptions?.tickIntervalMs && this.lastStartOptions.tickIntervalMs > 0) {
      const stepSize =
        this.lastStartOptions.stepSizeSeconds && this.lastStartOptions.stepSizeSeconds > 0
          ? this.lastStartOptions.stepSizeSeconds
          : 1.0;
      this.tickerInterval = setInterval(() => {
        if (this.lifecycle === 'RUNNING' && !this.isStepping) {
          this.advanceTime(stepSize).catch((err) => {
            this.lastError = err?.message ?? String(err);
            this.updateSnapshot();
          });
        }
      }, this.lastStartOptions.tickIntervalMs);
    }

    this.updateSnapshot();
  }

  /**
   * Advances simulation time deterministically by durationSeconds.
   * Enforces:
   * - No advancement while paused.
   * - Re-entrancy protection.
   * - SI MET seconds exclusively.
   * - Execution of all queued flight computer, comms, science, and decision operations.
   */
  public async advanceTime(durationSeconds: number): Promise<FlightComputerStepReport> {
    if (typeof durationSeconds !== 'number' || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      throw new TypeError(
        `advanceTime: durationSeconds must be a positive finite number. Received: ${durationSeconds}`
      );
    }

    if (this.lifecycle === 'PAUSED') {
      throw new Error('SimulationRuntime: Cannot advance simulation time while runtime is PAUSED. Call resume() first.');
    }

    if (this.lifecycle === 'COMPLETED' || this.lifecycle === 'FAILED') {
      throw new Error(`SimulationRuntime: Cannot advance simulation time in '${this.lifecycle}' state.`);
    }

    if (this.isStepping) {
      throw new Error('SimulationRuntime: Concurrent step advancement detected. A step is already in progress.');
    }

    this.isStepping = true;

    try {
      // 1. Advance avionics and flight computer
      const stepReport = await this.flightComputer.step(durationSeconds);
      const currentMET = this.flightComputer.getCurrentMETSeconds();

      // 2. Advance decision engine step (objective deadlines, candidate option expirations)
      this.decisionManager.step(durationSeconds, currentMET);

      // 3. Advance navigation and relative trajectory engine
      this.navManager.step(durationSeconds, currentMET);

      // 4. Advance surface mission and rover dynamics
      this.surfaceManager.step(durationSeconds, currentMET);

      // 5. Clear any previous non-fatal step errors
      this.lastError = undefined;

      // 5. Update snapshot and notify React subscribers
      this.updateSnapshot();

      return stepReport;
    } catch (err: any) {
      this.lastError = err?.message ?? String(err);
      this.updateSnapshot();
      throw err;
    } finally {
      this.isStepping = false;
    }
  }

  /**
   * Clears any active error from the runtime and snapshot.
   */
  public clearError(): void {
    this.lastError = undefined;
    this.updateSnapshot();
  }

  public dispose(): void {
    if (this.tickerInterval) {
      clearInterval(this.tickerInterval);
      this.tickerInterval = undefined;
    }

    this.lifecycle = 'COMPLETED';
    this.campaignManager?.detachRuntime();
    SimulationRuntime.activeInstances.delete(this.campaignId);

    this.updateSnapshot();
    this.listeners.clear();
  }

  /* -------------------------------------------------------------------------- */
  /* React Subscriptions (useSyncExternalStore contract)                         */
  /* -------------------------------------------------------------------------- */

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notifySubscribers(): void {
    for (const listener of Array.from(this.listeners)) {
      try {
        listener();
      } catch (err) {
        console.error('SimulationRuntime: subscriber threw unhandled error:', err);
      }
    }
  }

  private updateSnapshot(): void {
    this.currentSnapshot = this.computeSnapshot();
    this.notifySubscribers();
  }

  /* -------------------------------------------------------------------------- */
  /* Snapshot Construction (Pure Simulation Data Ingestion)                     */
  /* -------------------------------------------------------------------------- */

  private computeSnapshot(): SimulationSnapshot {
    const metSeconds = this.flightComputer.getCurrentMETSeconds();
    const formattedMET = this.eventEngine.getFormattedMET();
    const flightState = this.flightComputer.getExecutionController().getState();
    const subsystems = this.flightComputer.getSubsystemManager().getStatuses();

    // 1. Dynamic Power Budget computation
    const position = this.flightComputer.getPosition();
    const distanceAu = Math.max(0.1, position.distanceMetres / ASTRONOMICAL_UNIT_METRES);

    // Adjust electrical loads based on subsystem operational status
    const dynamicLoads = this.powerConfig.loads.map((load) => {
      if (load.category === 'instruments' && (subsystems.SCIENCE === 'OFF' || subsystems.SCIENCE === 'FAULT')) {
        return { ...load, powerWatts: 0 };
      }
      if (load.category === 'communication' && (subsystems.COMMUNICATIONS === 'OFF' || subsystems.COMMUNICATIONS === 'FAULT')) {
        return { ...load, powerWatts: 0 };
      }
      return load;
    });

    let powerBudget: PowerBudgetResult | undefined;
    try {
      powerBudget = calculatePowerBudget({
        ...this.powerConfig,
        distanceAu,
        loads: dynamicLoads,
      });
    } catch {
      // Retain undefined if power calculation encounters edge domain
    }

    // 2. Dynamic Thermal Equilibrium computation
    let thermalModel: ThermalModelResult | undefined;
    try {
      const dissipationWatts = powerBudget ? powerBudget.totalConsumptionWatts : 300;
      thermalModel = calculateThermalEquilibrium({
        ...this.thermalConfig,
        distanceAu,
        internalHeatDissipationWatts: dissipationWatts,
      });
    } catch {
      // Retain undefined if thermal calculation encounters edge domain
    }

    // 3. Propellant remaining
    const propSub = this.flightComputer.getSubsystemManager().getSubsystem('PROPULSION') as PropulsionSubsystem;
    const propellantRemainingKg = propSub?.getPropellantRemainingKg() ?? 0;

    // 4. Solid-state Onboard Storage
    const storageState = this.commManager.getStorage().getStorageState();
    const storageUtilization =
      storageState.totalCapacityBytes > 0
        ? (storageState.usedStorageBytes / storageState.totalCapacityBytes) * 100
        : 0;

    // 5. RF Communications & Pass Windows
    const ecefPointing = this.flightComputer.getResolvedECEFPosition(metSeconds);
    const visibleStations = this.commManager.evaluateVisibility(ecefPointing, metSeconds);
    const oneWayLightTimeSeconds = calculateOneWayLightTime(position.distanceMetres);

    // 6. Active Avionics Faults
    const faultManager = this.flightComputer.getFaultManager();
    const activeFaults = faultManager.getActiveFaults();
    const criticalFaults = faultManager.getFaultsBySeverity('CRITICAL');

    // 7. Synchronize Live Evidence Snapshot with Mission Decision Engine
    this.decisionManager.getEvidenceManager().ingestEngineeringSnapshot({
      currentMET: metSeconds,
      flightState,
      subsystemStatuses: subsystems,
      activeFaultCount: activeFaults.length,
      criticalFaultCount: criticalFaults.length,
      powerBudget,
      thermalModel,
      availablePropellantKg: propellantRemainingKg,
      storageCapacityBytes: storageState.totalCapacityBytes,
      storageUsedBytes: storageState.usedStorageBytes,
      isCommWindowActive: visibleStations.length > 0,
      currentRoundTripLightTimeSeconds: oneWayLightTimeSeconds * 2,
      parkingOrbitPrerequisiteMet: this.navManager?.isParkingOrbitPrerequisiteAuthorized?.() ?? false,
      navigationPhase: this.navManager?.getCurrentPhase?.(),
      campaignStageId: this.campaignManager?.getCurrentStageId?.(),
    });

    // 8. Mission Objectives & Decisions
    const evalReports = this.decisionManager.evaluateObjectives(metSeconds);
    const evalMap = new Map(evalReports.map((r) => [r.objectiveId, r]));
    const allObjectives = this.decisionManager.getObjectiveEvaluator().getAllObjectives();

    const objectives = allObjectives.map((obj) => {
      const evalReport = evalMap.get(obj.id);
      return {
        id: obj.id,
        title: obj.title,
        description: obj.description,
        priority: obj.priority,
        state: evalReport?.newState ?? obj.state,
        progressPercent: evalReport?.progressPercent ?? obj.progressPercent,
        satisfiesPrerequisites: evalReport?.satisfiesPrerequisites ?? true,
        unsatisfiedPrerequisites: evalReport?.unsatisfiedPrerequisites ?? [],
        deadlineMET: obj.deadlineMET,
        isCompleted: evalReport?.isCompleted ?? obj.state === 'COMPLETED',
        isFailed: evalReport?.isFailed ?? obj.state === 'FAILED',
        failureReason: evalReport?.failureReason ?? obj.failureReason,
        missingEvidenceDescriptions: evalReport?.missingEvidenceDescriptions ?? [],
      };
    });

    const availableDecisions = this.decisionManager.generateAndValidateOptions(metSeconds);
    const decisionHistory = this.decisionManager.getHistoryTracker().getAllRecords();
    const evidenceItems = this.decisionManager.getEvidenceManager().getAllEvidence();

    // 9. Science Registry Products & Anomalies
    const allL2 = this.scienceManager.getDataRegistry().getAllLevel2();
    const reasonProducts = allL2.filter((p): p is ReasonLevel2Product => p.instrument === 'REASON');
    const maspexProducts = allL2.filter((p): p is MaspexLevel2Product => p.instrument === 'MASPEX');
    const activeAnomalies = this.scienceManager.getAnomalyDetector().getAllAnomalies();

    // 10. Operational Mission Events
    const recentEvents = this.eventEngine.getExecutionHistory();

    return {
      campaignId: this.campaignId,
      lifecycle: this.lifecycle,
      metSeconds,
      formattedMET,
      flightState,
      subsystems: { ...subsystems },
      powerBudget,
      thermalModel,
      propellantRemainingKg,
      propellantCapacityKg: this.propellantCapacityKg,
      storage: {
        usedBytes: storageState.usedStorageBytes,
        capacityBytes: storageState.totalCapacityBytes,
        utilizationPercent: storageUtilization,
      },
      communications: {
        isWindowActive: visibleStations.length > 0,
        activeStationIds: visibleStations.map((s) => s.stationId),
        uplinkQueueLength: this.commManager
          .getCommandQueue()
          .getAllCommands()
          .filter((c) => c.status === 'QUEUED' || c.status === 'TRANSMITTING' || c.status === 'IN_TRANSIT').length,
        downlinkQueueLength: this.commManager
          .getTelemetryQueue()
          .getAllPackets()
          .filter((p) => p.status === 'QUEUED' || p.status === 'TRANSMITTING' || p.status === 'IN_TRANSIT').length,
        totalTransmittedBytes: 0,
        oneWayLightTimeSeconds,
      },
      faults: {
        activeCount: activeFaults.length,
        criticalCount: criticalFaults.length,
        activeFaults: [...activeFaults],
      },
      objectives,
      availableDecisions,
      decisionHistory,
      evidenceItems,
      activeAnomalies,
      scienceProducts: {
        reasonCount: reasonProducts.length,
        maspexCount: maspexProducts.length,
        totalCount: reasonProducts.length + maspexProducts.length,
      },
      recentEvents,
      campaign: this.campaignManager?.getSnapshot(),
      navigation: this.navManager?.getSnapshot(),
      surface: this.surfaceManager?.getSnapshot(),
      error: this.lastError,
    };
  }

  /* -------------------------------------------------------------------------- */
  /* Safe React Command Interface                                               */
  /* -------------------------------------------------------------------------- */

  public getAvailableDecisions(): readonly DecisionOption[] {
    const met = this.flightComputer.getCurrentMETSeconds();
    return this.decisionManager.generateAndValidateOptions(met);
  }

  public evaluateDecision(optionId: string): DecisionEvaluationReport {
    const options = this.getAvailableDecisions();
    const opt = options.find((o) => o.id === optionId);
    if (!opt) {
      throw new Error(`SimulationRuntime: Decision option '${optionId}' not found.`);
    }

    return {
      option: opt,
      isFeasible: opt.validationResult?.status === 'FEASIBLE',
      validationReasons: opt.validationResult?.reasons ?? [],
      missingResources: opt.validationResult?.missingResourceMetrics ?? [],
      compositeRiskScore: opt.riskAssessment.compositeRiskScore,
      highestRiskSeverity: opt.riskAssessment.highestSeverity,
    };
  }

  public proposeDecision(optionId: string): DecisionRecord {
    const met = this.flightComputer.getCurrentMETSeconds();
    const options = this.decisionManager.generateAndValidateOptions(met);
    const opt = options.find((o) => o.id === optionId);
    if (!opt) {
      throw new Error(`SimulationRuntime: Decision option '${optionId}' not found for proposal.`);
    }

    const record = this.decisionManager.proposeDecision(opt, met);
    this.updateSnapshot();
    return record;
  }

  public authorizeDecision(decisionId: string, approved: boolean, reason?: string): DecisionRecord {
    const met = this.flightComputer.getCurrentMETSeconds();
    const authReason = reason ?? (approved ? 'Authorized by Flight Director' : 'Rejected by Flight Director');
    const record = this.decisionManager.authorizeDecision(decisionId, approved, authReason, met);
    this.updateSnapshot();
    return record;
  }

  public async executeDecision(decisionId: string): Promise<DecisionExecutionResult> {
    const met = this.flightComputer.getCurrentMETSeconds();
    try {
      const result = await this.decisionManager.executeDecision(decisionId, met);
      this.updateSnapshot();
      return result;
    } catch (err: any) {
      this.lastError = err?.message ?? String(err);
      this.updateSnapshot();
      return {
        decisionId,
        success: false,
        executedAtMET: met,
        consequences: [],
        errorMessage: err?.message ?? String(err),
      };
    }
  }

  public getScienceProducts(): {
    reason: readonly ReasonLevel2Product[];
    maspex: readonly MaspexLevel2Product[];
    total: number;
  } {
    const allL2 = this.scienceManager.getDataRegistry().getAllLevel2();
    const reason = allL2.filter((p): p is ReasonLevel2Product => p.instrument === 'REASON');
    const maspex = allL2.filter((p): p is MaspexLevel2Product => p.instrument === 'MASPEX');
    return {
      reason,
      maspex,
      total: reason.length + maspex.length,
    };
  }

  public getMissionEvents(limit?: number): readonly EventExecutionResult[] {
    const history = this.eventEngine.getExecutionHistory();
    if (limit && limit > 0) {
      return history.slice(-limit);
    }
    return history;
  }

  public ingestScienceProduct(product: ScienceProductLevel2): void {
    const met = this.flightComputer.getCurrentMETSeconds();
    try {
      this.scienceManager.getDataRegistry().registerLevel2(product);
    } catch {
      // In standalone ingestion, registry might not contain parent L1 product
    }
    this.decisionManager.ingestScienceProduct(product, met);
    this.updateSnapshot();
  }

  public ingestAnomalyReport(anomaly: ScienceAnomalyReport): void {
    const met = this.flightComputer.getCurrentMETSeconds();
    this.decisionManager.ingestAnomalyReport(anomaly, met);
    this.updateSnapshot();
  }

  /* -------------------------------------------------------------------------- */
  /* Underlying Component Accessors (Engineering Auditing)                      */
  /* -------------------------------------------------------------------------- */

  public getFlightComputer(): FlightComputer {
    return this.flightComputer;
  }

  public getCommunicationManager(): CommunicationManager {
    return this.commManager;
  }

  public getScienceManager(): ScienceProcessingManager {
    return this.scienceManager;
  }

  public getDecisionManager(): MissionDecisionManager {
    return this.decisionManager;
  }

  public getEventEngine(): MissionEventEngine {
    return this.eventEngine;
  }

  public getCampaignManager(): CampaignManager {
    return this.campaignManager;
  }

  /* -------------------------------------------------------------------------- */
  /* Authoritative State Export & Restoration (CRIT-01)                         */
  /* -------------------------------------------------------------------------- */

  public exportSaveSnapshot(): AuthoritativeRuntimeSnapshot {
    const met = this.flightComputer.getCurrentMETSeconds();
    const clockState = this.eventEngine.getTimeController().getClockState();

    const fswController = this.flightComputer.getExecutionController();
    const propSub = this.flightComputer.getSubsystemManager().getSubsystem('PROPULSION') as PropulsionSubsystem;
    const faultManager = this.flightComputer.getFaultManager();

    const commStorage = this.commManager.getStorage();
    const commandQueue = this.commManager.getCommandQueue();
    const telemetryQueue = this.commManager.getTelemetryQueue();

    const scienceRegistry = this.scienceManager.getDataRegistry();
    const anomalyDetector = this.scienceManager.getAnomalyDetector();

    const authEngine = this.decisionManager.getAuthorizationEngine();
    const historyTracker = this.decisionManager.getHistoryTracker();
    const evidenceManager = this.decisionManager.getEvidenceManager();

    const scheduler = this.eventEngine.getScheduler();

    return {
      schemaVersion: 1,
      campaignId: this.campaignId,
      metSeconds: met,
      clock: {
        metSeconds: clockState.metSeconds,
        isRunning: clockState.isRunning,
        epochTimestampSeconds: clockState.epochTimestampSeconds,
      },
      flightComputer: {
        flightState: fswController.getState(),
        stateHistory: fswController.getTransitionHistory(),
        subsystemStatuses: this.flightComputer.getSubsystemManager().getStatuses(),
        propellantRemainingKg: propSub?.getPropellantRemainingKg() ?? 0,
        propellantCapacityKg: this.propellantCapacityKg,
        activeFaults: faultManager.getActiveFaults(),
        faultHistory: faultManager.getFaultHistory(),
      },
      communications: {
        storagePackets: commStorage.getAllPackets(),
        commandQueue: commandQueue.getAllCommands(),
        telemetryQueue: telemetryQueue.getAllPackets(),
      },
      science: {
        level0Products: scienceRegistry.getAllLevel0(),
        level1Products: scienceRegistry.getAllLevel1(),
        level2Products: scienceRegistry.getAllLevel2(),
        anomalies: anomalyDetector.getAllAnomalies(),
      },
      decisions: {
        decisionHistory: historyTracker.getAllRecords(),
        authorizedRecords: authEngine.getAllRecords(),
        evidenceItems: [...evidenceManager.getAllEvidence()],
      },
      events: {
        scheduledEvents: scheduler.getAllEvents(),
        sequenceCounter: scheduler.getSequenceCounter(),
        executionHistory: this.eventEngine.getExecutionHistory(),
      },
      navigation: this.navManager.exportState(),
      surface: this.surfaceManager.exportState(),
    };
  }

  public restoreSaveSnapshot(snapshot: AuthoritativeRuntimeSnapshot): void {
    if (!snapshot || typeof snapshot !== 'object') {
      throw new TypeError('restoreSaveSnapshot: snapshot must be an object.');
    }
    if (snapshot.schemaVersion !== 1) {
      throw new Error(`restoreSaveSnapshot: Unsupported snapshot schemaVersion '${snapshot.schemaVersion}'.`);
    }

    // 1. Restore Mission Clock and TimeController
    this.eventEngine.getTimeController().restoreState({
      metSeconds: snapshot.clock.metSeconds,
      isRunning: snapshot.clock.isRunning,
      epochTimestampSeconds: snapshot.clock.epochTimestampSeconds,
    });

    // 2. Restore Flight Computer & Subsystems
    this.flightComputer.getExecutionController().restoreState(
      snapshot.flightComputer.flightState,
      snapshot.flightComputer.stateHistory
    );
    this.flightComputer.getSubsystemManager().restoreStatuses(snapshot.flightComputer.subsystemStatuses);
    const propSub = this.flightComputer.getSubsystemManager().getSubsystem('PROPULSION') as PropulsionSubsystem;
    if (propSub && typeof snapshot.flightComputer.propellantRemainingKg === 'number') {
      propSub.setPropellantRemainingKg(snapshot.flightComputer.propellantRemainingKg);
    }
    this.flightComputer.getFaultManager().restoreFaults(
      snapshot.flightComputer.activeFaults,
      snapshot.flightComputer.faultHistory
    );

    // 3. Restore Communications
    this.commManager.getStorage().restorePackets(snapshot.communications.storagePackets);
    this.commManager.getCommandQueue().restoreCommands(snapshot.communications.commandQueue);
    this.commManager.getTelemetryQueue().restorePackets(snapshot.communications.telemetryQueue);

    // 4. Restore Science
    this.scienceManager.getDataRegistry().restoreProducts(
      snapshot.science.level0Products,
      snapshot.science.level1Products,
      snapshot.science.level2Products
    );
    this.scienceManager.getAnomalyDetector().restoreAnomalies(snapshot.science.anomalies);

    // 5. Restore Decisions & Evidence
    this.decisionManager.getHistoryTracker().restoreHistory(snapshot.decisions.decisionHistory);
    this.decisionManager.getAuthorizationEngine().clear();
    this.decisionManager.getAuthorizationEngine().restoreRecords(snapshot.decisions.authorizedRecords);
    this.decisionManager.getEvidenceManager().restoreEvidence(snapshot.decisions.evidenceItems);

    // 6. Restore Event Engine & Scheduler
    this.eventEngine.getScheduler().restoreEvents(
      snapshot.events.scheduledEvents,
      snapshot.events.sequenceCounter
    );
    this.eventEngine.restoreExecutionHistory(snapshot.events.executionHistory);

    // 7. Restore Navigation State (backward-compatible)
    if (snapshot.navigation) {
      this.navManager.restoreState(snapshot.navigation);
    }

    // 8. Restore Surface Mission State (backward-compatible)
    if (snapshot.surface) {
      this.surfaceManager.restoreState(snapshot.surface);
    }

    // 9. Refresh current snapshot and notify listeners
    this.updateSnapshot();
  }

  /* -------------------------------------------------------------------------- */
  /* Navigation & Astrodynamics Command Delegation                              */
  /* -------------------------------------------------------------------------- */

  public getNavigationManager(): NavigationManager {
    return this.navManager;
  }

  public validateNavigationManeuver(maneuverId: string): ManeuverValidationReport {
    return this.navManager.validateManeuver(maneuverId);
  }

  public async executeNavigationManeuver(maneuverId: string): Promise<ManeuverExecutionResult> {
    const currentMET = this.flightComputer.getCurrentMETSeconds();
    const result = await this.navManager.executeManeuver(maneuverId, currentMET);
    this.updateSnapshot();
    return result;
  }

  public triggerReconnaissanceScan(): { success: boolean; bytesGenerated: number; reason?: string } {
    const currentMET = this.flightComputer.getCurrentMETSeconds();
    const result = this.navManager.triggerReconnaissanceScan(currentMET);
    if (result.success && result.level0Product) {
      const pipelineRes = this.scienceManager.processCompletePipeline(result.level0Product.id, currentMET);
      if (pipelineRes.level2Product) {
        this.decisionManager.ingestScienceProduct(pipelineRes.level2Product, currentMET);
      }
      if (pipelineRes.anomalyReport) {
        this.decisionManager.ingestAnomalyReport(pipelineRes.anomalyReport, currentMET);
      }
    }
    this.updateSnapshot();
    return {
      success: result.success,
      bytesGenerated: result.bytesGenerated,
      reason: result.reason,
    };
  }

  /* -------------------------------------------------------------------------- */
  /* Surface Mission & Micro-Rover Command Delegation                           */
  /* -------------------------------------------------------------------------- */

  public getSurfaceMissionManager(): SurfaceMissionManager {
    return this.surfaceManager;
  }

  public deploySurfaceRover(): { success: boolean; message: string } {
    const currentMET = this.flightComputer.getCurrentMETSeconds();
    const result = this.surfaceManager.deploySurfaceRover(currentMET);
    this.updateSnapshot();
    return result;
  }

  public executeRoverTraverse(targetX: number, targetY: number): TraverseExecutionResult {
    const currentMET = this.flightComputer.getCurrentMETSeconds();
    const result = this.surfaceManager.executeTraverse(targetX, targetY, currentMET);
    this.updateSnapshot();
    return result;
  }

  public executeSurfaceScience(instrumentId: SurfaceInstrumentId): ScienceAcquisitionResult {
    const currentMET = this.flightComputer.getCurrentMETSeconds();
    const result = this.surfaceManager.executeScience(instrumentId, currentMET);
    this.updateSnapshot();
    return result;
  }

  public transmitSurfaceDataToRelay(): { success: boolean; bytesUploaded: number; message: string } {
    const currentMET = this.flightComputer.getCurrentMETSeconds();
    const result = this.surfaceManager.transmitDataToRelay(currentMET);
    this.updateSnapshot();
    return result;
  }

  public setRoverOperatingMode(mode: RoverOperatingMode): void {
    this.surfaceManager.setOperatingMode(mode);
    this.updateSnapshot();
  }
}
