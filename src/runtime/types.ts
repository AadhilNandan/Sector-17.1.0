/**
 * SECTOR 17 — Simulation Runtime Types
 * Dedicated integration contracts connecting the authoritative simulation core
 * with the React application layer.
 */

import type {
  MissionExecutionState,
  SubsystemType,
  SubsystemStatus,
  SpacecraftPositionState,
  FlightComputerStepReport,
  Fault,
} from '../simulation/flightSoftware/types';
import type {
  PowerBudgetResult,
  PowerBudgetInput,
  ThermalModelResult,
  ThermalModelInput,
  EventExecutionResult,
} from '../simulation/types';
import type {
  DecisionOption,
  DecisionRecord,
  DecisionExecutionResult,
  DecisionEvidenceItem,
  ObjectivePriority,
  ObjectiveState,
} from '../simulation/missionDecision/types';
import type {
  ScienceAnomalyReport,
  ReasonLevel2Product,
  MaspexLevel2Product,
} from '../simulation/science/types';

/**
 * Runtime lifecycle states governing the simulation execution orchestrator.
 * Clearly distinct from the FlightComputer's own flight state machine (MissionExecutionState).
 */
export type RuntimeLifecycleState =
  | 'INITIALIZING'
  | 'READY'
  | 'RUNNING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'FAILED';

/**
 * Storage metrics summary for the UI.
 */
export interface StorageSnapshot {
  readonly usedBytes: number;
  readonly capacityBytes: number;
  readonly utilizationPercent: number;
}

/**
 * Communication metrics summary for the UI.
 */
export interface CommunicationsSnapshot {
  readonly isWindowActive: boolean;
  readonly activeStationIds: readonly string[];
  readonly uplinkQueueLength: number;
  readonly downlinkQueueLength: number;
  readonly totalTransmittedBytes: number;
  readonly oneWayLightTimeSeconds: number;
}

/**
 * Fault metrics summary for the UI.
 */
export interface FaultsSnapshot {
  readonly activeCount: number;
  readonly criticalCount: number;
  readonly activeFaults: readonly Fault[];
}

/**
 * Science metrics summary for the UI.
 */
export interface ScienceProductsSnapshot {
  readonly reasonCount: number;
  readonly maspexCount: number;
  readonly totalCount: number;
}

/**
 * Enriched objective snapshot for the mission control dashboard.
 */
export interface MissionObjectiveSnapshot {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly priority: ObjectivePriority;
  readonly state: ObjectiveState;
  readonly progressPercent: number;
  readonly satisfiesPrerequisites: boolean;
  readonly unsatisfiedPrerequisites: readonly string[];
  readonly deadlineMET?: number;
  readonly isCompleted: boolean;
  readonly isFailed: boolean;
  readonly failureReason?: string;
  readonly missingEvidenceDescriptions: readonly string[];
}

/**
 * Immutable simulation snapshot exposed to React components.
 * Referentially stable when underlying simulation state has not mutated.
 */
export interface SimulationSnapshot {
  readonly campaignId: string;
  readonly lifecycle: RuntimeLifecycleState;
  readonly metSeconds: number;
  readonly formattedMET: string;
  readonly flightState: MissionExecutionState;
  readonly subsystems: Readonly<Record<SubsystemType, SubsystemStatus>>;
  readonly powerBudget?: Readonly<PowerBudgetResult>;
  readonly thermalModel?: Readonly<ThermalModelResult>;
  readonly propellantRemainingKg: number;
  readonly propellantCapacityKg: number;
  readonly storage: StorageSnapshot;
  readonly communications: CommunicationsSnapshot;
  readonly faults: FaultsSnapshot;
  readonly objectives: readonly MissionObjectiveSnapshot[];
  readonly availableDecisions: readonly DecisionOption[];
  readonly decisionHistory: readonly DecisionRecord[];
  readonly evidenceItems: readonly DecisionEvidenceItem[];
  readonly activeAnomalies: readonly ScienceAnomalyReport[];
  readonly scienceProducts: ScienceProductsSnapshot;
  readonly recentEvents: readonly EventExecutionResult[];
  readonly error?: string;
}

/**
 * Configuration options for initializing a SimulationRuntime instance.
 */
export interface SimulationRuntimeConfig {
  campaignId?: string;
  epochTimestampSeconds?: number;
  initialState?: MissionExecutionState;
  initialPosition?: SpacecraftPositionState;
  initialPropellantKg?: number;
  propellantCapacityKg?: number;
  storageCapacityBytes?: number;
  autoExecuteCommands?: boolean;
  autoGenerateGroundAcks?: boolean;
  powerConfig?: Partial<PowerBudgetInput>;
  thermalConfig?: Partial<ThermalModelInput>;
}

/**
 * Options for continuous simulation progression.
 */
export interface RuntimeStartOptions {
  tickIntervalMs?: number;
  stepSizeSeconds?: number;
}

/**
 * Report generated when evaluating a candidate decision option.
 */
export interface DecisionEvaluationReport {
  readonly option: DecisionOption;
  readonly isFeasible: boolean;
  readonly validationReasons: readonly string[];
  readonly missingResources: readonly string[];
  readonly compositeRiskScore: number;
  readonly highestRiskSeverity: string;
}

/**
 * Public command interface exposed by the SimulationRuntime to React.
 */
export interface RuntimeCommandInterface {
  getSnapshot(): Readonly<SimulationSnapshot>;
  start(options?: RuntimeStartOptions): void;
  pause(): void;
  resume(): void;
  advanceTime(seconds: number): Promise<FlightComputerStepReport>;
  clearError(): void;
  dispose(): void;
  getAvailableDecisions(): readonly DecisionOption[];
  evaluateDecision(optionId: string): DecisionEvaluationReport;
  proposeDecision(optionId: string): DecisionRecord;
  authorizeDecision(decisionId: string, approved: boolean, reason?: string): DecisionRecord;
  executeDecision(decisionId: string): Promise<DecisionExecutionResult>;
  getScienceProducts(): {
    reason: readonly ReasonLevel2Product[];
    maspex: readonly MaspexLevel2Product[];
    total: number;
  };
  getMissionEvents(limit?: number): readonly EventExecutionResult[];
}
