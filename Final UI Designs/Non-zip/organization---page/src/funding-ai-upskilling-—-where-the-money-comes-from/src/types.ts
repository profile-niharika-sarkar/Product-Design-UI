export type EntityType = 'corporate' | 'solopreneur' | 'public_sector';

export interface FundingRoute {
  id: string;
  title: string;
  statute: string;
  entityType: EntityType;
  shortDesc: string;
  fullDesc: string;
  capAmount?: string;
  keyRequirements: string[];
  watchOuts: string[];
  stackableWith: string[];
}

export interface StateGrantInfo {
  state: string;
  programName: string;
  coverage: string;
  frequency: string;
  eligibleEntities: string;
  websiteHint?: string;
  notes: string;
}

export interface StackCalculationResult {
  totalEstimatedValue: number;
  perEmployeeValue: number;
  discretionaryBudgetCost: number;
  eligiblePrograms: string[];
  notes: string[];
}
