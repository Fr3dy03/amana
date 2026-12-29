import { Buffer } from "buffer";
import { Address, xdr } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}




export const Errors = {
  1: {message:"AlreadyInitialized"},
  2: {message:"NotInitialized"},
  3: {message:"InvalidThreshold"},
  4: {message:"InvalidSignatories"},
  5: {message:"InvalidAmount"},
  6: {message:"InvalidRecipient"},
  7: {message:"InvalidInput"},
  8: {message:"InsufficientAvailable"},
  9: {message:"Unauthorized"},
  10: {message:"RequestNotFound"},
  11: {message:"NotPending"},
  12: {message:"AlreadyApproved"},
  13: {message:"ThresholdNotMet"},
  14: {message:"DuplicateRequest"},
  15: {message:"InsufficientBalance"},
  16: {message:"CancellationNotAllowed"},
  17: {message:"InvalidToken"},
  /**
   * Structural asset-list problem (empty, duplicates or too many entries).
   */
  18: {message:"InvalidAssets"},
  /**
   * Asset contract address is not on the fund's approved allowlist.
   */
  19: {message:"AssetNotApproved"}
}


/**
 * Closed vocabulary of expenditure categories (allocation buckets).
 */
export enum Category {
  Water = 0,
  Education = 1,
  Health = 2,
  Energy = 3,
  Infrastructure = 4,
  Environment = 5,
  Enterprise = 6,
  Other = 7,
}


/**
 * Per-asset accounting snapshot (all base units of `asset`).
 */
export interface AssetStats {
  asset: string;
  available: i128;
  paid_count: u32;
  pending_count: u32;
  reserved: i128;
  /**
 * Live token balance held by the contract (SAC `balance`).
 */
token_balance: i128;
  total_deposited: i128;
  total_paid: i128;
}


export interface FundConfig {
  admin: string;
  /**
 * Approved asset SAC addresses (immutable after initialization).
 */
assets: Array<string>;
  fund_id: string;
  initialized_at: u64;
  signatories: Array<string>;
  threshold: u32;
}


export interface Disbursement {
  amount: i128;
  approvals: u32;
  /**
 * SAC address of the asset this request is denominated in.
 * Immutable: fixed at creation and never editable.
 */
asset: string;
  category: Category;
  created_at: u64;
  creator: string;
  executed_at: u64;
  id: u64;
  purpose: string;
  recipient: string;
  resolution_ref: string;
  status: DisbursementStatus;
}



export enum DisbursementStatus {
  Pending = 0,
  Paid = 1,
  Cancelled = 2,
}




export interface Client {
  /**
   * Construct and simulate a deposit transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Pull `amount` of the approved `asset` from `from` into the contract.
   * Permissionless: any address may fund the community fund.
   * Returns the asset's new cumulative deposited total.
   */
  deposit: ({asset, from, amount}: {asset: string, from: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a get_fund transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_fund: (options?: MethodOptions) => Promise<AssembledTransaction<Result<FundConfig>>>

  /**
   * Construct and simulate a get_stats transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Accounting snapshots for **every** approved asset (one entry each).
   * No combined totals: assets are never summed together.
   */
  get_stats: (options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<AssetStats>>>>

  /**
   * Construct and simulate a get_assets transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Approved asset SAC addresses (immutable allowlist).
   */
  get_assets: (options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<string>>>>

  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Initialize the fund: fixed admin, **immutable approved asset list**
   * (SAC addresses), signatories and threshold. Callable exactly once;
   * requires the admin's authorization.
   */
  initialize: ({admin, assets, fund_id, signatories, threshold}: {admin: string, assets: Array<string>, fund_id: string, signatories: Array<string>, threshold: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_balance transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Live balance of one approved asset held by the contract.
   */
  get_balance: ({asset}: {asset: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a has_approved transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  has_approved: ({request_id, signer}: {request_id: u64, signer: string}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a get_approvals transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Addresses of the designated signatories that have approved a request.
   */
  get_approvals: ({request_id}: {request_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<string>>>>

  /**
   * Construct and simulate a get_asset_stats transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Per-asset accounting snapshot. All values in the asset's base units.
   */
  get_asset_stats: ({asset}: {asset: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<AssetStats>>>

  /**
   * Construct and simulate a get_signatories transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_signatories: (options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<string>>>>

  /**
   * Construct and simulate a get_disbursement transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_disbursement: ({id}: {id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Disbursement>>>

  /**
   * Construct and simulate a list_disbursements transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Page through disbursements: up to `limit` (clamped to 1..=50) records
   * starting at `start_id` (>= 1). Each record carries its asset address.
   */
  list_disbursements: ({start_id, limit}: {start_id: u64, limit: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<Disbursement>>>>

  /**
   * Construct and simulate a cancel_disbursement transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Cancel a pending request and release its reservation in its own asset.
   * Policy: only the fund administrator, and only while the request is
   * Pending (executed requests can never be undone).
   */
  cancel_disbursement: ({caller, request_id}: {caller: string, request_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a create_disbursement transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Create a disbursement request in an approved asset. Only the fund
   * administrator may create requests. The amount is reserved against the
   * **same asset's** available balance. The asset is immutable afterwards.
   */
  create_disbursement: ({creator, asset, recipient, amount, category, purpose, resolution_ref}: {creator: string, asset: string, recipient: string, amount: i128, category: Category, purpose: string, resolution_ref: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u64>>>

  /**
   * Construct and simulate a approve_disbursement transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Record one designated signatory's approval of a pending request.
   * Shared rules across every asset: each signatory authorizes their own
   * transaction; duplicates and non-signatories are rejected.
   */
  approve_disbursement: ({signer, request_id}: {signer: string, request_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a execute_disbursement transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Execute an approved disbursement in the **request's own asset**.
   * Permissionless once the on-chain approval threshold is met.
   */
  execute_disbursement: ({request_id}: {request_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Disbursement>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAEwAAAAAAAAASQWxyZWFkeUluaXRpYWxpemVkAAAAAAABAAAAAAAAAA5Ob3RJbml0aWFsaXplZAAAAAAAAgAAAAAAAAAQSW52YWxpZFRocmVzaG9sZAAAAAMAAAAAAAAAEkludmFsaWRTaWduYXRvcmllcwAAAAAABAAAAAAAAAANSW52YWxpZEFtb3VudAAAAAAAAAUAAAAAAAAAEEludmFsaWRSZWNpcGllbnQAAAAGAAAAAAAAAAxJbnZhbGlkSW5wdXQAAAAHAAAAAAAAABVJbnN1ZmZpY2llbnRBdmFpbGFibGUAAAAAAAAIAAAAAAAAAAxVbmF1dGhvcml6ZWQAAAAJAAAAAAAAAA9SZXF1ZXN0Tm90Rm91bmQAAAAACgAAAAAAAAAKTm90UGVuZGluZwAAAAAACwAAAAAAAAAPQWxyZWFkeUFwcHJvdmVkAAAAAAwAAAAAAAAAD1RocmVzaG9sZE5vdE1ldAAAAAANAAAAAAAAABBEdXBsaWNhdGVSZXF1ZXN0AAAADgAAAAAAAAATSW5zdWZmaWNpZW50QmFsYW5jZQAAAAAPAAAAAAAAABZDYW5jZWxsYXRpb25Ob3RBbGxvd2VkAAAAAAAQAAAAAAAAAAxJbnZhbGlkVG9rZW4AAAARAAAARlN0cnVjdHVyYWwgYXNzZXQtbGlzdCBwcm9ibGVtIChlbXB0eSwgZHVwbGljYXRlcyBvciB0b28gbWFueSBlbnRyaWVzKS4AAAAAAA1JbnZhbGlkQXNzZXRzAAAAAAAAEgAAAD9Bc3NldCBjb250cmFjdCBhZGRyZXNzIGlzIG5vdCBvbiB0aGUgZnVuZCdzIGFwcHJvdmVkIGFsbG93bGlzdC4AAAAAEEFzc2V0Tm90QXBwcm92ZWQAAAAT",
        "AAAABQAAAAAAAAAAAAAAB0RlcG9zaXQAAAAAAQAAAAdkZXBvc2l0AAAAAAQAAAAAAAAABWFzc2V0AAAAAAAAEwAAAAEAAAAAAAAABGZyb20AAAATAAAAAQAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAAAAAAPdG90YWxfZGVwb3NpdGVkAAAAAAsAAAAAAAAAAg==",
        "AAAAAwAAAEFDbG9zZWQgdm9jYWJ1bGFyeSBvZiBleHBlbmRpdHVyZSBjYXRlZ29yaWVzIChhbGxvY2F0aW9uIGJ1Y2tldHMpLgAAAAAAAAAAAAAIQ2F0ZWdvcnkAAAAIAAAAAAAAAAVXYXRlcgAAAAAAAAAAAAAAAAAACUVkdWNhdGlvbgAAAAAAAAEAAAAAAAAABkhlYWx0aAAAAAAAAgAAAAAAAAAGRW5lcmd5AAAAAAADAAAAAAAAAA5JbmZyYXN0cnVjdHVyZQAAAAAABAAAAAAAAAALRW52aXJvbm1lbnQAAAAABQAAAAAAAAAKRW50ZXJwcmlzZQAAAAAABgAAAAAAAAAFT3RoZXIAAAAAAAAH",
        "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",
        "AAAABQAAAAAAAAAAAAAAFURpc2J1cnNlbWVudENhbmNlbGxlZAAAAAAAAAEAAAAWZGlzYnVyc2VtZW50X2NhbmNlbGxlZAAAAAAABAAAAAAAAAACaWQAAAAAAAYAAAABAAAAAAAAAAZjYWxsZXIAAAAAABMAAAABAAAAAAAAAAVhc3NldAAAAAAAABMAAAAAAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAg==",
        "AAAAAAAAALFQdWxsIGBhbW91bnRgIG9mIHRoZSBhcHByb3ZlZCBgYXNzZXRgIGZyb20gYGZyb21gIGludG8gdGhlIGNvbnRyYWN0LgpQZXJtaXNzaW9ubGVzczogYW55IGFkZHJlc3MgbWF5IGZ1bmQgdGhlIGNvbW11bml0eSBmdW5kLgpSZXR1cm5zIHRoZSBhc3NldCdzIG5ldyBjdW11bGF0aXZlIGRlcG9zaXRlZCB0b3RhbC4AAAAAAAAHZGVwb3NpdAAAAAADAAAAAAAAAAVhc3NldAAAAAAAABMAAAAAAAAABGZyb20AAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAABAAAD6QAAAAsAAAfQAAAABUVycm9yAAAA",
        "AAAAAAAAAAAAAAAIZ2V0X2Z1bmQAAAAAAAAAAQAAA+kAAAfQAAAACkZ1bmRDb25maWcAAAAAB9AAAAAFRXJyb3IAAAA=",
        "AAAAAAAAAHlBY2NvdW50aW5nIHNuYXBzaG90cyBmb3IgKipldmVyeSoqIGFwcHJvdmVkIGFzc2V0IChvbmUgZW50cnkgZWFjaCkuCk5vIGNvbWJpbmVkIHRvdGFsczogYXNzZXRzIGFyZSBuZXZlciBzdW1tZWQgdG9nZXRoZXIuAAAAAAAACWdldF9zdGF0cwAAAAAAAAAAAAABAAAD6QAAA+oAAAfQAAAACkFzc2V0U3RhdHMAAAAAB9AAAAAFRXJyb3IAAAA=",
        "AAAAAAAAADNBcHByb3ZlZCBhc3NldCBTQUMgYWRkcmVzc2VzIChpbW11dGFibGUgYWxsb3dsaXN0KS4AAAAACmdldF9hc3NldHMAAAAAAAAAAAABAAAD6QAAA+oAAAATAAAH0AAAAAVFcnJvcgAAAA==",
        "AAAAAAAAAKpJbml0aWFsaXplIHRoZSBmdW5kOiBmaXhlZCBhZG1pbiwgKippbW11dGFibGUgYXBwcm92ZWQgYXNzZXQgbGlzdCoqCihTQUMgYWRkcmVzc2VzKSwgc2lnbmF0b3JpZXMgYW5kIHRocmVzaG9sZC4gQ2FsbGFibGUgZXhhY3RseSBvbmNlOwpyZXF1aXJlcyB0aGUgYWRtaW4ncyBhdXRob3JpemF0aW9uLgAAAAAACmluaXRpYWxpemUAAAAAAAUAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAGYXNzZXRzAAAAAAPqAAAAEwAAAAAAAAAHZnVuZF9pZAAAAAAQAAAAAAAAAAtzaWduYXRvcmllcwAAAAPqAAAAEwAAAAAAAAAJdGhyZXNob2xkAAAAAAAABAAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=",
        "AAAAAAAAADhMaXZlIGJhbGFuY2Ugb2Ygb25lIGFwcHJvdmVkIGFzc2V0IGhlbGQgYnkgdGhlIGNvbnRyYWN0LgAAAAtnZXRfYmFsYW5jZQAAAAABAAAAAAAAAAVhc3NldAAAAAAAABMAAAABAAAD6QAAAAsAAAfQAAAABUVycm9yAAAA",
        "AAAAAAAAAAAAAAAMaGFzX2FwcHJvdmVkAAAAAgAAAAAAAAAKcmVxdWVzdF9pZAAAAAAABgAAAAAAAAAGc2lnbmVyAAAAAAATAAAAAQAAAAE=",
        "AAAAAAAAAEVBZGRyZXNzZXMgb2YgdGhlIGRlc2lnbmF0ZWQgc2lnbmF0b3JpZXMgdGhhdCBoYXZlIGFwcHJvdmVkIGEgcmVxdWVzdC4AAAAAAAANZ2V0X2FwcHJvdmFscwAAAAAAAAEAAAAAAAAACnJlcXVlc3RfaWQAAAAAAAYAAAABAAAD6QAAA+oAAAATAAAH0AAAAAVFcnJvcgAAAA==",
        "AAAAAAAAAERQZXItYXNzZXQgYWNjb3VudGluZyBzbmFwc2hvdC4gQWxsIHZhbHVlcyBpbiB0aGUgYXNzZXQncyBiYXNlIHVuaXRzLgAAAA9nZXRfYXNzZXRfc3RhdHMAAAAAAQAAAAAAAAAFYXNzZXQAAAAAAAATAAAAAQAAA+kAAAfQAAAACkFzc2V0U3RhdHMAAAAAB9AAAAAFRXJyb3IAAAA=",
        "AAAAAAAAAAAAAAAPZ2V0X3NpZ25hdG9yaWVzAAAAAAAAAAABAAAD6QAAA+oAAAATAAAH0AAAAAVFcnJvcgAAAA==",
        "AAAAAAAAAAAAAAAQZ2V0X2Rpc2J1cnNlbWVudAAAAAEAAAAAAAAAAmlkAAAAAAAGAAAAAQAAA+kAAAfQAAAADERpc2J1cnNlbWVudAAAB9AAAAAFRXJyb3IAAAA=",
        "AAAAAAAAAItQYWdlIHRocm91Z2ggZGlzYnVyc2VtZW50czogdXAgdG8gYGxpbWl0YCAoY2xhbXBlZCB0byAxLi49NTApIHJlY29yZHMKc3RhcnRpbmcgYXQgYHN0YXJ0X2lkYCAoPj0gMSkuIEVhY2ggcmVjb3JkIGNhcnJpZXMgaXRzIGFzc2V0IGFkZHJlc3MuAAAAABJsaXN0X2Rpc2J1cnNlbWVudHMAAAAAAAIAAAAAAAAACHN0YXJ0X2lkAAAABgAAAAAAAAAFbGltaXQAAAAAAAAEAAAAAQAAA+kAAAPqAAAH0AAAAAxEaXNidXJzZW1lbnQAAAfQAAAABUVycm9yAAAA",
        "AAAAAAAAALpDYW5jZWwgYSBwZW5kaW5nIHJlcXVlc3QgYW5kIHJlbGVhc2UgaXRzIHJlc2VydmF0aW9uIGluIGl0cyBvd24gYXNzZXQuClBvbGljeTogb25seSB0aGUgZnVuZCBhZG1pbmlzdHJhdG9yLCBhbmQgb25seSB3aGlsZSB0aGUgcmVxdWVzdCBpcwpQZW5kaW5nIChleGVjdXRlZCByZXF1ZXN0cyBjYW4gbmV2ZXIgYmUgdW5kb25lKS4AAAAAABNjYW5jZWxfZGlzYnVyc2VtZW50AAAAAAIAAAAAAAAABmNhbGxlcgAAAAAAEwAAAAAAAAAKcmVxdWVzdF9pZAAAAAAABgAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=",
        "AAAAAAAAAM5DcmVhdGUgYSBkaXNidXJzZW1lbnQgcmVxdWVzdCBpbiBhbiBhcHByb3ZlZCBhc3NldC4gT25seSB0aGUgZnVuZAphZG1pbmlzdHJhdG9yIG1heSBjcmVhdGUgcmVxdWVzdHMuIFRoZSBhbW91bnQgaXMgcmVzZXJ2ZWQgYWdhaW5zdCB0aGUKKipzYW1lIGFzc2V0J3MqKiBhdmFpbGFibGUgYmFsYW5jZS4gVGhlIGFzc2V0IGlzIGltbXV0YWJsZSBhZnRlcndhcmRzLgAAAAAAE2NyZWF0ZV9kaXNidXJzZW1lbnQAAAAABwAAAAAAAAAHY3JlYXRvcgAAAAATAAAAAAAAAAVhc3NldAAAAAAAABMAAAAAAAAACXJlY2lwaWVudAAAAAAAABMAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAIY2F0ZWdvcnkAAAfQAAAACENhdGVnb3J5AAAAAAAAAAdwdXJwb3NlAAAAABAAAAAAAAAADnJlc29sdXRpb25fcmVmAAAAAAAQAAAAAQAAA+kAAAAGAAAH0AAAAAVFcnJvcgAAAA==",
        "AAAAAAAAAL9SZWNvcmQgb25lIGRlc2lnbmF0ZWQgc2lnbmF0b3J5J3MgYXBwcm92YWwgb2YgYSBwZW5kaW5nIHJlcXVlc3QuClNoYXJlZCBydWxlcyBhY3Jvc3MgZXZlcnkgYXNzZXQ6IGVhY2ggc2lnbmF0b3J5IGF1dGhvcml6ZXMgdGhlaXIgb3duCnRyYW5zYWN0aW9uOyBkdXBsaWNhdGVzIGFuZCBub24tc2lnbmF0b3JpZXMgYXJlIHJlamVjdGVkLgAAAAAUYXBwcm92ZV9kaXNidXJzZW1lbnQAAAACAAAAAAAAAAZzaWduZXIAAAAAABMAAAAAAAAACnJlcXVlc3RfaWQAAAAAAAYAAAABAAAD6QAAAAQAAAfQAAAABUVycm9yAAAA",
        "AAAAAAAAAHxFeGVjdXRlIGFuIGFwcHJvdmVkIGRpc2J1cnNlbWVudCBpbiB0aGUgKipyZXF1ZXN0J3Mgb3duIGFzc2V0KiouClBlcm1pc3Npb25sZXNzIG9uY2UgdGhlIG9uLWNoYWluIGFwcHJvdmFsIHRocmVzaG9sZCBpcyBtZXQuAAAAFGV4ZWN1dGVfZGlzYnVyc2VtZW50AAAAAQAAAAAAAAAKcmVxdWVzdF9pZAAAAAAABgAAAAEAAAPpAAAH0AAAAAxEaXNidXJzZW1lbnQAAAfQAAAABUVycm9yAAAA" ]),
      options
    )
  }
  /** Parse a raw contract event (topics + data) into a typed event object. */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): { name: string; data: Record<string, unknown> } | undefined {
    return this.spec.parseEvent(topics, data) as { name: string; data: Record<string, unknown> } | undefined;
  }
  public readonly fromJSON = {
    deposit: this.txFromJSON<Result<i128>>,
        get_fund: this.txFromJSON<Result<FundConfig>>,
        get_stats: this.txFromJSON<Result<Array<AssetStats>>>,
        get_assets: this.txFromJSON<Result<Array<string>>>,
        initialize: this.txFromJSON<Result<void>>,
        get_balance: this.txFromJSON<Result<i128>>,
        has_approved: this.txFromJSON<boolean>,
        get_approvals: this.txFromJSON<Result<Array<string>>>,
        get_asset_stats: this.txFromJSON<Result<AssetStats>>,
        get_signatories: this.txFromJSON<Result<Array<string>>>,
        get_disbursement: this.txFromJSON<Result<Disbursement>>,
        list_disbursements: this.txFromJSON<Result<Array<Disbursement>>>,
        cancel_disbursement: this.txFromJSON<Result<void>>,
        create_disbursement: this.txFromJSON<Result<u64>>,
        approve_disbursement: this.txFromJSON<Result<u32>>,
        execute_disbursement: this.txFromJSON<Result<Disbursement>>
  }
}