import {Address} from '@stellar/stellar-sdk';

    /**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "AlreadyInitialized" },
  2 : { message: "NotInitialized" },
  3 : { message: "InvalidThreshold" },
  4 : { message: "InvalidSignatories" },
  5 : { message: "InvalidAmount" },
  6 : { message: "InvalidRecipient" },
  7 : { message: "InvalidInput" },
  8 : { message: "InsufficientAvailable" },
  9 : { message: "Unauthorized" },
  10 : { message: "RequestNotFound" },
  11 : { message: "NotPending" },
  12 : { message: "AlreadyApproved" },
  13 : { message: "ThresholdNotMet" },
  14 : { message: "DuplicateRequest" },
  15 : { message: "InsufficientBalance" },
  16 : { message: "CancellationNotAllowed" },
  17 : { message: "InvalidToken" }
}

/**
 * Event: Deposit
 */
export interface DepositEvent {
  name: "Deposit";
  data: {
    from: string;
    amount?: bigint;
    total_deposited?: bigint;
  };
}

/**
 * Closed vocabulary of expenditure categories (allocation buckets).
 * The contract validates every request against this enum so that
 * allocation reporting stays consistent across the fund.
 */
export enum Category {
  /**
   * Enum Case: Water
   */
  Water = 0,
  /**
   * Enum Case: Education
   */
  Education = 1,
  /**
   * Enum Case: Health
   */
  Health = 2,
  /**
   * Enum Case: Energy
   */
  Energy = 3,
  /**
   * Enum Case: Infrastructure
   */
  Infrastructure = 4,
  /**
   * Enum Case: Environment
   */
  Environment = 5,
  /**
   * Enum Case: Enterprise
   */
  Enterprise = 6,
  /**
   * Enum Case: Other
   */
  Other = 7
}

/**
 * Struct: FundStats
 */
export interface FundStats {
  available: bigint;
  disbursement_count: bigint;
  paid_count: number;
  pending_count: number;
  reserved: bigint;
  token_balance: bigint;
  total_deposited: bigint;
  total_paid: bigint;
}

/**
 * Struct: FundConfig
 */
export interface FundConfig {
  admin: string;
  fund_id: string;
  initialized_at: bigint;
  signatories: Array<string>;
  threshold: number;
  token: string;
}

/**
 * Struct: Disbursement
 */
export interface Disbursement {
  amount: bigint;
  approvals: number;
  category: Category;
  created_at: bigint;
  creator: string;
  executed_at: bigint;
  id: bigint;
  purpose: string;
  recipient: string;
  resolution_ref: string;
  status: DisbursementStatus;
}

/**
 * Event: FundInitialized
 */
export interface FundInitializedEvent {
  name: "FundInitialized";
  data: {
    admin: string;
    token: string;
    threshold?: number;
    fund_id?: string;
  };
}

/**
 * Event: DisbursementPaid
 */
export interface DisbursementPaidEvent {
  name: "DisbursementPaid";
  data: {
    id: bigint;
    recipient: string;
    amount?: bigint;
    executed_at?: bigint;
  };
}

/**
 * Enum: DisbursementStatus
 */
export enum DisbursementStatus {
  /**
   * Enum Case: Pending
   */
  Pending = 0,
  /**
   * Enum Case: Paid
   */
  Paid = 1,
  /**
   * Enum Case: Cancelled
   */
  Cancelled = 2
}

/**
 * Event: DisbursementCreated
 */
export interface DisbursementCreatedEvent {
  name: "DisbursementCreated";
  data: {
    id: bigint;
    category: Category;
    creator?: string;
    recipient?: string;
    amount?: bigint;
    purpose?: string;
    resolution_ref?: string;
  };
}

/**
 * Event: DisbursementApproved
 */
export interface DisbursementApprovedEvent {
  name: "DisbursementApproved";
  data: {
    id: bigint;
    signer: string;
    approvals?: number;
    threshold?: number;
  };
}

/**
 * Event: DisbursementCancelled
 */
export interface DisbursementCancelledEvent {
  name: "DisbursementCancelled";
  data: {
    id: bigint;
    caller: string;
    amount?: bigint;
  };
}
    export type ContractEvent = DepositEvent | FundInitializedEvent | DisbursementPaidEvent | DisbursementCreatedEvent | DisbursementApprovedEvent | DisbursementCancelledEvent;
    