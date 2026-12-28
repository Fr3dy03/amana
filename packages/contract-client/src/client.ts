import {Error, FundConfig, FundStats, Disbursement, Category, ContractEvent} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

export interface Client {
  /**
   * Pull `amount` of the fund token from `from` into the contract.
   * Permissionless: any address may fund the community fund.
   */
  deposit(args: { from: string | Address; amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, Error>>>;
  get_fund(options?: MethodOptions): Promise<AssembledTransaction<Result<FundConfig, Error>>>;
  get_stats(options?: MethodOptions): Promise<AssembledTransaction<Result<FundStats, Error>>>;
  /**
   * Initialize the fund: fixed admin, token, signatories and threshold.
   * Callable exactly once; requires the admin's authorization.
   */
  initialize(args: { admin: string | Address; token: string | Address; fund_id: string; signatories: Array<string | Address>; threshold: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Live token balance held by the contract (from the token contract).
   */
  get_balance(options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, Error>>>;
  has_approved(args: { request_id: bigint; signer: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
  /**
   * Addresses of the designated signatories that have approved a request.
   */
  get_approvals(args: { request_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<Array<string>, Error>>>;
  get_signatories(options?: MethodOptions): Promise<AssembledTransaction<Result<Array<string>, Error>>>;
  get_disbursement(args: { id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<Disbursement, Error>>>;
  /**
   * Page through disbursements: up to `limit` (clamped to 1..=50) records
   * starting at `start_id` (>= 1).
   */
  list_disbursements(args: { start_id: bigint; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<Array<Disbursement>, Error>>>;
  /**
   * Cancel a pending request and release its reservation.
   * Policy: only the fund administrator may cancel, and only while the
   * request is Pending (executed requests can never be undone).
   */
  cancel_disbursement(args: { caller: string | Address; request_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Create a disbursement request. Only the fund administrator may create
   * requests. The amount is reserved against the fund's available balance.
   */
  create_disbursement(args: { creator: string | Address; recipient: string | Address; amount: bigint; category: Category; purpose: string; resolution_ref: string }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, Error>>>;
  /**
   * Record one designated signatory's approval of a pending request.
   * Each signatory authorizes their own transaction via `require_auth`.
   */
  approve_disbursement(args: { signer: string | Address; request_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Execute an approved disbursement. Permissionless once the on-chain
   * approval threshold is met — the rule, not the caller, releases funds.
   */
  execute_disbursement(args: { request_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<Disbursement, Error>>>;
}

export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAEQAAAAAAAAASQWxyZWFkeUluaXRpYWxpemVkAAAAAAABAAAAAAAAAA5Ob3RJbml0aWFsaXplZAAAAAAAAgAAAAAAAAAQSW52YWxpZFRocmVzaG9sZAAAAAMAAAAAAAAAEkludmFsaWRTaWduYXRvcmllcwAAAAAABAAAAAAAAAANSW52YWxpZEFtb3VudAAAAAAAAAUAAAAAAAAAEEludmFsaWRSZWNpcGllbnQAAAAGAAAAAAAAAAxJbnZhbGlkSW5wdXQAAAAHAAAAAAAAABVJbnN1ZmZpY2llbnRBdmFpbGFibGUAAAAAAAAIAAAAAAAAAAxVbmF1dGhvcml6ZWQAAAAJAAAAAAAAAA9SZXF1ZXN0Tm90Rm91bmQAAAAACgAAAAAAAAAKTm90UGVuZGluZwAAAAAACwAAAAAAAAAPQWxyZWFkeUFwcHJvdmVkAAAAAAwAAAAAAAAAD1RocmVzaG9sZE5vdE1ldAAAAAANAAAAAAAAABBEdXBsaWNhdGVSZXF1ZXN0AAAADgAAAAAAAAATSW5zdWZmaWNpZW50QmFsYW5jZQAAAAAPAAAAAAAAABZDYW5jZWxsYXRpb25Ob3RBbGxvd2VkAAAAAAAQAAAAAAAAAAxJbnZhbGlkVG9rZW4AAAAR", "AAAABQAAAAAAAAAAAAAAB0RlcG9zaXQAAAAAAQAAAAdkZXBvc2l0AAAAAAMAAAAAAAAABGZyb20AAAATAAAAAQAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAAAAAAPdG90YWxfZGVwb3NpdGVkAAAAAAsAAAAAAAAAAg==", "AAAAAwAAALdDbG9zZWQgdm9jYWJ1bGFyeSBvZiBleHBlbmRpdHVyZSBjYXRlZ29yaWVzIChhbGxvY2F0aW9uIGJ1Y2tldHMpLgpUaGUgY29udHJhY3QgdmFsaWRhdGVzIGV2ZXJ5IHJlcXVlc3QgYWdhaW5zdCB0aGlzIGVudW0gc28gdGhhdAphbGxvY2F0aW9uIHJlcG9ydGluZyBzdGF5cyBjb25zaXN0ZW50IGFjcm9zcyB0aGUgZnVuZC4AAAAAAAAAAAhDYXRlZ29yeQAAAAgAAAAAAAAABVdhdGVyAAAAAAAAAAAAAAAAAAAJRWR1Y2F0aW9uAAAAAAAAAQAAAAAAAAAGSGVhbHRoAAAAAAACAAAAAAAAAAZFbmVyZ3kAAAAAAAMAAAAAAAAADkluZnJhc3RydWN0dXJlAAAAAAAEAAAAAAAAAAtFbnZpcm9ubWVudAAAAAAFAAAAAAAAAApFbnRlcnByaXNlAAAAAAAGAAAAAAAAAAVPdGhlcgAAAAAAAAc=", "AAAAAQAAAAAAAAAAAAAACUZ1bmRTdGF0cwAAAAAAAAgAAAAAAAAACWF2YWlsYWJsZQAAAAAAAAsAAAAAAAAAEmRpc2J1cnNlbWVudF9jb3VudAAAAAAABgAAAAAAAAAKcGFpZF9jb3VudAAAAAAABAAAAAAAAAANcGVuZGluZ19jb3VudAAAAAAAAAQAAAAAAAAACHJlc2VydmVkAAAACwAAAAAAAAANdG9rZW5fYmFsYW5jZQAAAAAAAAsAAAAAAAAAD3RvdGFsX2RlcG9zaXRlZAAAAAALAAAAAAAAAAp0b3RhbF9wYWlkAAAAAAAL", "AAAAAQAAAAAAAAAAAAAACkZ1bmRDb25maWcAAAAAAAYAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAHZnVuZF9pZAAAAAAQAAAAAAAAAA5pbml0aWFsaXplZF9hdAAAAAAABgAAAAAAAAALc2lnbmF0b3JpZXMAAAAD6gAAABMAAAAAAAAACXRocmVzaG9sZAAAAAAAAAQAAAAAAAAABXRva2VuAAAAAAAAEw==", "AAAAAQAAAAAAAAAAAAAADERpc2J1cnNlbWVudAAAAAsAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAJYXBwcm92YWxzAAAAAAAABAAAAAAAAAAIY2F0ZWdvcnkAAAfQAAAACENhdGVnb3J5AAAAAAAAAApjcmVhdGVkX2F0AAAAAAAGAAAAAAAAAAdjcmVhdG9yAAAAABMAAAAAAAAAC2V4ZWN1dGVkX2F0AAAAAAYAAAAAAAAAAmlkAAAAAAAGAAAAAAAAAAdwdXJwb3NlAAAAABAAAAAAAAAACXJlY2lwaWVudAAAAAAAABMAAAAAAAAADnJlc29sdXRpb25fcmVmAAAAAAAQAAAAAAAAAAZzdGF0dXMAAAAAB9AAAAASRGlzYnVyc2VtZW50U3RhdHVzAAA=", "AAAABQAAAAAAAAAAAAAAD0Z1bmRJbml0aWFsaXplZAAAAAABAAAAEGZ1bmRfaW5pdGlhbGl6ZWQAAAAEAAAAAAAAAAVhZG1pbgAAAAAAABMAAAABAAAAAAAAAAV0b2tlbgAAAAAAABMAAAABAAAAAAAAAAl0aHJlc2hvbGQAAAAAAAAEAAAAAAAAAAAAAAAHZnVuZF9pZAAAAAAQAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAAEERpc2J1cnNlbWVudFBhaWQAAAABAAAAEWRpc2J1cnNlbWVudF9wYWlkAAAAAAAABAAAAAAAAAACaWQAAAAAAAYAAAABAAAAAAAAAAlyZWNpcGllbnQAAAAAAAATAAAAAQAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAAAAAALZXhlY3V0ZWRfYXQAAAAABgAAAAAAAAAC", "AAAAAwAAAAAAAAAAAAAAEkRpc2J1cnNlbWVudFN0YXR1cwAAAAAAAwAAAAAAAAAHUGVuZGluZwAAAAAAAAAAAAAAAARQYWlkAAAAAQAAAAAAAAAJQ2FuY2VsbGVkAAAAAAAAAg==", "AAAABQAAAAAAAAAAAAAAE0Rpc2J1cnNlbWVudENyZWF0ZWQAAAAAAQAAABRkaXNidXJzZW1lbnRfY3JlYXRlZAAAAAcAAAAAAAAAAmlkAAAAAAAGAAAAAQAAAAAAAAAIY2F0ZWdvcnkAAAfQAAAACENhdGVnb3J5AAAAAQAAAAAAAAAHY3JlYXRvcgAAAAATAAAAAAAAAAAAAAAJcmVjaXBpZW50AAAAAAAAEwAAAAAAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAAAAAAB3B1cnBvc2UAAAAAEAAAAAAAAAAAAAAADnJlc29sdXRpb25fcmVmAAAAAAAQAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAAFERpc2J1cnNlbWVudEFwcHJvdmVkAAAAAQAAABVkaXNidXJzZW1lbnRfYXBwcm92ZWQAAAAAAAAEAAAAAAAAAAJpZAAAAAAABgAAAAEAAAAAAAAABnNpZ25lcgAAAAAAEwAAAAEAAAAAAAAACWFwcHJvdmFscwAAAAAAAAQAAAAAAAAAAAAAAAl0aHJlc2hvbGQAAAAAAAAEAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAAFURpc2J1cnNlbWVudENhbmNlbGxlZAAAAAAAAAEAAAAWZGlzYnVyc2VtZW50X2NhbmNlbGxlZAAAAAAAAwAAAAAAAAACaWQAAAAAAAYAAAABAAAAAAAAAAZjYWxsZXIAAAAAABMAAAABAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAg==", "AAAAAAAAAHdQdWxsIGBhbW91bnRgIG9mIHRoZSBmdW5kIHRva2VuIGZyb20gYGZyb21gIGludG8gdGhlIGNvbnRyYWN0LgpQZXJtaXNzaW9ubGVzczogYW55IGFkZHJlc3MgbWF5IGZ1bmQgdGhlIGNvbW11bml0eSBmdW5kLgAAAAAHZGVwb3NpdAAAAAACAAAAAAAAAARmcm9tAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAQAAA+kAAAALAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAIZ2V0X2Z1bmQAAAAAAAAAAQAAA+kAAAfQAAAACkZ1bmRDb25maWcAAAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAJZ2V0X3N0YXRzAAAAAAAAAAAAAAEAAAPpAAAH0AAAAAlGdW5kU3RhdHMAAAAAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAH5Jbml0aWFsaXplIHRoZSBmdW5kOiBmaXhlZCBhZG1pbiwgdG9rZW4sIHNpZ25hdG9yaWVzIGFuZCB0aHJlc2hvbGQuCkNhbGxhYmxlIGV4YWN0bHkgb25jZTsgcmVxdWlyZXMgdGhlIGFkbWluJ3MgYXV0aG9yaXphdGlvbi4AAAAAAAppbml0aWFsaXplAAAAAAAFAAAAAAAAAAVhZG1pbgAAAAAAABMAAAAAAAAABXRva2VuAAAAAAAAEwAAAAAAAAAHZnVuZF9pZAAAAAAQAAAAAAAAAAtzaWduYXRvcmllcwAAAAPqAAAAEwAAAAAAAAAJdGhyZXNob2xkAAAAAAAABAAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAEJMaXZlIHRva2VuIGJhbGFuY2UgaGVsZCBieSB0aGUgY29udHJhY3QgKGZyb20gdGhlIHRva2VuIGNvbnRyYWN0KS4AAAAAAAtnZXRfYmFsYW5jZQAAAAAAAAAAAQAAA+kAAAALAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAMaGFzX2FwcHJvdmVkAAAAAgAAAAAAAAAKcmVxdWVzdF9pZAAAAAAABgAAAAAAAAAGc2lnbmVyAAAAAAATAAAAAQAAAAE=", "AAAAAAAAAEVBZGRyZXNzZXMgb2YgdGhlIGRlc2lnbmF0ZWQgc2lnbmF0b3JpZXMgdGhhdCBoYXZlIGFwcHJvdmVkIGEgcmVxdWVzdC4AAAAAAAANZ2V0X2FwcHJvdmFscwAAAAAAAAEAAAAAAAAACnJlcXVlc3RfaWQAAAAAAAYAAAABAAAD6QAAA+oAAAATAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAPZ2V0X3NpZ25hdG9yaWVzAAAAAAAAAAABAAAD6QAAA+oAAAATAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAQZ2V0X2Rpc2J1cnNlbWVudAAAAAEAAAAAAAAAAmlkAAAAAAAGAAAAAQAAA+kAAAfQAAAADERpc2J1cnNlbWVudAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAGRQYWdlIHRocm91Z2ggZGlzYnVyc2VtZW50czogdXAgdG8gYGxpbWl0YCAoY2xhbXBlZCB0byAxLi49NTApIHJlY29yZHMKc3RhcnRpbmcgYXQgYHN0YXJ0X2lkYCAoPj0gMSkuAAAAEmxpc3RfZGlzYnVyc2VtZW50cwAAAAAAAgAAAAAAAAAIc3RhcnRfaWQAAAAGAAAAAAAAAAVsaW1pdAAAAAAAAAQAAAABAAAD6QAAA+oAAAfQAAAADERpc2J1cnNlbWVudAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAALRDYW5jZWwgYSBwZW5kaW5nIHJlcXVlc3QgYW5kIHJlbGVhc2UgaXRzIHJlc2VydmF0aW9uLgpQb2xpY3k6IG9ubHkgdGhlIGZ1bmQgYWRtaW5pc3RyYXRvciBtYXkgY2FuY2VsLCBhbmQgb25seSB3aGlsZSB0aGUKcmVxdWVzdCBpcyBQZW5kaW5nIChleGVjdXRlZCByZXF1ZXN0cyBjYW4gbmV2ZXIgYmUgdW5kb25lKS4AAAATY2FuY2VsX2Rpc2J1cnNlbWVudAAAAAACAAAAAAAAAAZjYWxsZXIAAAAAABMAAAAAAAAACnJlcXVlc3RfaWQAAAAAAAYAAAABAAAD6QAAAAIAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAIxDcmVhdGUgYSBkaXNidXJzZW1lbnQgcmVxdWVzdC4gT25seSB0aGUgZnVuZCBhZG1pbmlzdHJhdG9yIG1heSBjcmVhdGUKcmVxdWVzdHMuIFRoZSBhbW91bnQgaXMgcmVzZXJ2ZWQgYWdhaW5zdCB0aGUgZnVuZCdzIGF2YWlsYWJsZSBiYWxhbmNlLgAAABNjcmVhdGVfZGlzYnVyc2VtZW50AAAAAAYAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAAJcmVjaXBpZW50AAAAAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAhjYXRlZ29yeQAAB9AAAAAIQ2F0ZWdvcnkAAAAAAAAAB3B1cnBvc2UAAAAAEAAAAAAAAAAOcmVzb2x1dGlvbl9yZWYAAAAAABAAAAABAAAD6QAAAAYAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAIRSZWNvcmQgb25lIGRlc2lnbmF0ZWQgc2lnbmF0b3J5J3MgYXBwcm92YWwgb2YgYSBwZW5kaW5nIHJlcXVlc3QuCkVhY2ggc2lnbmF0b3J5IGF1dGhvcml6ZXMgdGhlaXIgb3duIHRyYW5zYWN0aW9uIHZpYSBgcmVxdWlyZV9hdXRoYC4AAAAUYXBwcm92ZV9kaXNidXJzZW1lbnQAAAACAAAAAAAAAAZzaWduZXIAAAAAABMAAAAAAAAACnJlcXVlc3RfaWQAAAAAAAYAAAABAAAD6QAAAAQAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAIpFeGVjdXRlIGFuIGFwcHJvdmVkIGRpc2J1cnNlbWVudC4gUGVybWlzc2lvbmxlc3Mgb25jZSB0aGUgb24tY2hhaW4KYXBwcm92YWwgdGhyZXNob2xkIGlzIG1ldCDigJQgdGhlIHJ1bGUsIG5vdCB0aGUgY2FsbGVyLCByZWxlYXNlcyBmdW5kcy4AAAAAABRleGVjdXRlX2Rpc2J1cnNlbWVudAAAAAEAAAAAAAAACnJlcXVlc3RfaWQAAAAAAAYAAAABAAAD6QAAB9AAAAAMRGlzYnVyc2VtZW50AAAH0AAAAAVFcnJvcgAAAA=="]),
      options
    );
  }

   static deploy<T = Client>(options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options);
  }
  public readonly fromJson = {
    deposit : this.txFromJson<Result<bigint, Error>>,  get_fund : this.txFromJson<Result<FundConfig, Error>>,  get_stats : this.txFromJson<Result<FundStats, Error>>,  initialize : this.txFromJson<Result<null, Error>>,  get_balance : this.txFromJson<Result<bigint, Error>>,  has_approved : this.txFromJson<boolean>,  get_approvals : this.txFromJson<Result<Array<string>, Error>>,  get_signatories : this.txFromJson<Result<Array<string>, Error>>,  get_disbursement : this.txFromJson<Result<Disbursement, Error>>,  list_disbursements : this.txFromJson<Result<Array<Disbursement>, Error>>,  cancel_disbursement : this.txFromJson<Result<null, Error>>,  create_disbursement : this.txFromJson<Result<bigint, Error>>,  approve_disbursement : this.txFromJson<Result<number, Error>>,  execute_disbursement : this.txFromJson<Result<Disbursement, Error>>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "Deposit" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  depositEventFilter(topicValues?: { from?: string | Address }): string[] {
    return this.spec.eventTopicFilter("Deposit", topicValues);
  }
  /**
   * Build a topics filter row for the "FundInitialized" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  fundInitializedEventFilter(topicValues?: { admin?: string | Address; token?: string | Address }): string[] {
    return this.spec.eventTopicFilter("FundInitialized", topicValues);
  }
  /**
   * Build a topics filter row for the "DisbursementPaid" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  disbursementPaidEventFilter(topicValues?: { id?: bigint; recipient?: string | Address }): string[] {
    return this.spec.eventTopicFilter("DisbursementPaid", topicValues);
  }
  /**
   * Build a topics filter row for the "DisbursementCreated" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  disbursementCreatedEventFilter(topicValues?: { id?: bigint; category?: Category }): string[] {
    return this.spec.eventTopicFilter("DisbursementCreated", topicValues);
  }
  /**
   * Build a topics filter row for the "DisbursementApproved" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  disbursementApprovedEventFilter(topicValues?: { id?: bigint; signer?: string | Address }): string[] {
    return this.spec.eventTopicFilter("DisbursementApproved", topicValues);
  }
  /**
   * Build a topics filter row for the "DisbursementCancelled" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  disbursementCancelledEventFilter(topicValues?: { id?: bigint; caller?: string | Address }): string[] {
    return this.spec.eventTopicFilter("DisbursementCancelled", topicValues);
  }
}