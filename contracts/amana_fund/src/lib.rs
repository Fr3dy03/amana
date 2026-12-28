#![no_std]
//! AMANA community fund contract.
//!
//! One contract instance manages one community fund: it holds the fund's
//! SEP-41 token balance (e.g. Stellar Testnet USDC), records disbursement
//! requests from the fund administrator, collects on-chain approvals from
//! designated signatories, and releases funds only when the configured
//! approval threshold has been reached.
//!
//! Full behaviour is specified in `docs/CONTRACT_SPECIFICATION.md`.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Env,
    String, Symbol, Val, Vec,
};

/// Maximum number of signatories accepted at initialization.
pub const MAX_SIGNATORIES: u32 = 10;
/// String length bounds (characters are bytes here; inputs are ASCII in practice).
pub const MAX_FUND_ID_LEN: u32 = 64;
pub const MAX_PURPOSE_LEN: u32 = 200;
pub const MAX_RESOLUTION_LEN: u32 = 64;
/// Hard cap for `list_disbursements` page size.
pub const MAX_LIST_LIMIT: u32 = 50;

/// Storage TTL management. Ledger close is ~5s, so 1 day ≈ 17,280 ledgers.
/// Extend rent to ~90 days whenever a live entry falls below ~30 days.
const TTL_THRESHOLD: u32 = 518_400; // ~30 days
const TTL_EXTEND_TO: u32 = 1_555_200; // ~90 days

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidThreshold = 3,
    InvalidSignatories = 4,
    InvalidAmount = 5,
    InvalidRecipient = 6,
    InvalidInput = 7,
    InsufficientAvailable = 8,
    Unauthorized = 9,
    RequestNotFound = 10,
    NotPending = 11,
    AlreadyApproved = 12,
    ThresholdNotMet = 13,
    DuplicateRequest = 14,
    InsufficientBalance = 15,
    CancellationNotAllowed = 16,
    InvalidToken = 17,
}

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum DisbursementStatus {
    Pending = 0,
    Paid = 1,
    Cancelled = 2,
}

/// Closed vocabulary of expenditure categories (allocation buckets).
/// The contract validates every request against this enum so that
/// allocation reporting stays consistent across the fund.
#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Category {
    Water = 0,
    Education = 1,
    Health = 2,
    Energy = 3,
    Infrastructure = 4,
    Environment = 5,
    Enterprise = 6,
    Other = 7,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FundConfig {
    pub fund_id: String,
    pub admin: Address,
    pub token: Address,
    pub threshold: u32,
    pub signatories: Vec<Address>,
    pub initialized_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Disbursement {
    pub id: u64,
    pub creator: Address,
    pub recipient: Address,
    pub amount: i128,
    pub category: Category,
    pub purpose: String,
    pub resolution_ref: String,
    pub approvals: u32,
    pub status: DisbursementStatus,
    pub created_at: u64,
    pub executed_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FundStats {
    pub token_balance: i128,
    pub total_deposited: i128,
    pub total_paid: i128,
    pub reserved: i128,
    pub available: i128,
    pub disbursement_count: u64,
    pub pending_count: u32,
    pub paid_count: u32,
}

/// Storage keys. Instance: Fund, DisbCount, totals. Persistent: per-request
/// records, approvals, signatory registry, duplicate fingerprints.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Fund,
    DisbCount,
    Disb(u64),
    Approved(u64, Address),
    Signatory(Address),
    Dedupe(Address, i128, String),
    TotalDeposited,
    TotalPaid,
    Reserved,
}

// ---------------------------------------------------------------------------
// Contract events (published via the `#[contractevent]` macro).
// Topic 0 is the snake_case struct name; `#[topic]` fields follow in order;
// the remaining fields form the event data map.
// ---------------------------------------------------------------------------

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FundInitialized {
    #[topic]
    pub admin: Address,
    #[topic]
    pub token: Address,
    pub threshold: u32,
    pub fund_id: String,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Deposit {
    #[topic]
    pub from: Address,
    pub amount: i128,
    pub total_deposited: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DisbursementCreated {
    #[topic]
    pub id: u64,
    #[topic]
    pub category: Category,
    pub creator: Address,
    pub recipient: Address,
    pub amount: i128,
    pub purpose: String,
    pub resolution_ref: String,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DisbursementApproved {
    #[topic]
    pub id: u64,
    #[topic]
    pub signer: Address,
    pub approvals: u32,
    pub threshold: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DisbursementPaid {
    #[topic]
    pub id: u64,
    #[topic]
    pub recipient: Address,
    pub amount: i128,
    pub executed_at: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DisbursementCancelled {
    #[topic]
    pub id: u64,
    #[topic]
    pub caller: Address,
    pub amount: i128,
}

fn get_instance_i128(env: &Env, key: &DataKey) -> i128 {
    env.storage().instance().get(key).unwrap_or(0)
}

fn set_instance_i128(env: &Env, key: &DataKey, value: i128) {
    env.storage().instance().set(key, &value);
}

fn read_fund(env: &Env) -> Result<FundConfig, Error> {
    env.storage()
        .instance()
        .get(&DataKey::Fund)
        .ok_or(Error::NotInitialized)
}

/// Bump the contract instance TTL so global state stays live.
fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn put_disbursement(env: &Env, d: &Disbursement) {
    let key = DataKey::Disb(d.id);
    env.storage().persistent().set(&key, d);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn check_text(value: &String, max_len: u32) -> Result<(), Error> {
    if value.is_empty() || value.len() > max_len {
        return Err(Error::InvalidInput);
    }
    Ok(())
}

fn dedupe_key(recipient: &Address, amount: i128, resolution_ref: &String) -> DataKey {
    DataKey::Dedupe(recipient.clone(), amount, resolution_ref.clone())
}

#[contract]
pub struct AmanaFund;

#[contractimpl]
impl AmanaFund {
    /// Initialize the fund: fixed admin, token, signatories and threshold.
    /// Callable exactly once; requires the admin's authorization.
    pub fn initialize(
        env: Env,
        admin: Address,
        token: Address,
        fund_id: String,
        signatories: Vec<Address>,
        threshold: u32,
    ) -> Result<(), Error> {
        admin.require_auth();
        if env.storage().instance().has(&DataKey::Fund) {
            return Err(Error::AlreadyInitialized);
        }
        let n = signatories.len();
        if n == 0 || n > MAX_SIGNATORIES {
            return Err(Error::InvalidSignatories);
        }
        if threshold == 0 || threshold > n {
            return Err(Error::InvalidThreshold);
        }
        if fund_id.is_empty() || fund_id.len() > MAX_FUND_ID_LEN {
            return Err(Error::InvalidInput);
        }
        // Reject duplicate signatories (bounded O(n^2), n <= 10).
        for i in 0..n {
            let a = signatories.get_unchecked(i);
            for j in (i + 1)..n {
                if a == signatories.get_unchecked(j) {
                    return Err(Error::InvalidSignatories);
                }
            }
        }
        // Probe the token: it must answer SEP-41 `decimals()`.
        let probe = env.try_invoke_contract::<u32, soroban_sdk::Error>(
            &token,
            &Symbol::new(&env, "decimals"),
            Vec::<Val>::new(&env),
        );
        if !matches!(probe, Ok(Ok(_))) {
            return Err(Error::InvalidToken);
        }

        for i in 0..n {
            let signer = signatories.get_unchecked(i);
            let key = DataKey::Signatory(signer);
            env.storage().persistent().set(&key, &true);
            env.storage()
                .persistent()
                .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
        }

        let fund = FundConfig {
            fund_id: fund_id.clone(),
            admin: admin.clone(),
            token: token.clone(),
            threshold,
            signatories,
            initialized_at: env.ledger().timestamp(),
        };
        env.storage().instance().set(&DataKey::Fund, &fund);
        env.storage().instance().set(&DataKey::DisbCount, &0u64);
        set_instance_i128(&env, &DataKey::TotalDeposited, 0);
        set_instance_i128(&env, &DataKey::TotalPaid, 0);
        set_instance_i128(&env, &DataKey::Reserved, 0);
        bump_instance(&env);

        FundInitialized {
            admin,
            token,
            threshold,
            fund_id,
        }
        .publish(&env);
        Ok(())
    }

    /// Pull `amount` of the fund token from `from` into the contract.
    /// Permissionless: any address may fund the community fund.
    pub fn deposit(env: Env, from: Address, amount: i128) -> Result<i128, Error> {
        let fund = read_fund(&env)?;
        from.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let token = token::TokenClient::new(&env, &fund.token);
        token.transfer(&from, env.current_contract_address(), &amount);

        let total = get_instance_i128(&env, &DataKey::TotalDeposited)
            .checked_add(amount)
            .ok_or(Error::InvalidAmount)?;
        set_instance_i128(&env, &DataKey::TotalDeposited, total);
        bump_instance(&env);

        Deposit {
            from,
            amount,
            total_deposited: total,
        }
        .publish(&env);
        Ok(total)
    }

    /// Create a disbursement request. Only the fund administrator may create
    /// requests. The amount is reserved against the fund's available balance.
    pub fn create_disbursement(
        env: Env,
        creator: Address,
        recipient: Address,
        amount: i128,
        category: Category,
        purpose: String,
        resolution_ref: String,
    ) -> Result<u64, Error> {
        let fund = read_fund(&env)?;
        creator.require_auth();
        if creator != fund.admin {
            return Err(Error::Unauthorized);
        }
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        if recipient == env.current_contract_address() {
            return Err(Error::InvalidRecipient);
        }
        check_text(&purpose, MAX_PURPOSE_LEN)?;
        check_text(&resolution_ref, MAX_RESOLUTION_LEN)?;

        let token = token::TokenClient::new(&env, &fund.token);
        let balance = token.balance(&env.current_contract_address());
        let reserved = get_instance_i128(&env, &DataKey::Reserved);
        let available = balance
            .checked_sub(reserved)
            .ok_or(Error::InsufficientAvailable)?;
        if amount > available {
            return Err(Error::InsufficientAvailable);
        }

        // Reject an identical pending request (accidental double submission).
        let dedupe = dedupe_key(&recipient, amount, &resolution_ref);
        if env.storage().persistent().has(&dedupe) {
            return Err(Error::DuplicateRequest);
        }

        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::DisbCount)
            .unwrap_or(0);
        let id = count.checked_add(1).ok_or(Error::InvalidInput)?;
        env.storage().instance().set(&DataKey::DisbCount, &id);

        let record = Disbursement {
            id,
            creator: creator.clone(),
            recipient: recipient.clone(),
            amount,
            category,
            purpose: purpose.clone(),
            resolution_ref: resolution_ref.clone(),
            approvals: 0,
            status: DisbursementStatus::Pending,
            created_at: env.ledger().timestamp(),
            executed_at: 0,
        };
        put_disbursement(&env, &record);

        env.storage().persistent().set(&dedupe, &true);
        env.storage()
            .persistent()
            .extend_ttl(&dedupe, TTL_THRESHOLD, TTL_EXTEND_TO);

        let reserved = reserved.checked_add(amount).ok_or(Error::InvalidAmount)?;
        set_instance_i128(&env, &DataKey::Reserved, reserved);
        bump_instance(&env);

        DisbursementCreated {
            id,
            category,
            creator,
            recipient,
            amount,
            purpose,
            resolution_ref,
        }
        .publish(&env);
        Ok(id)
    }

    /// Record one designated signatory's approval of a pending request.
    /// Each signatory authorizes their own transaction via `require_auth`.
    pub fn approve_disbursement(env: Env, signer: Address, request_id: u64) -> Result<u32, Error> {
        let fund = read_fund(&env)?;
        signer.require_auth();
        let signer_key = DataKey::Signatory(signer.clone());
        if !env.storage().persistent().has(&signer_key) {
            return Err(Error::Unauthorized);
        }

        let disb_key = DataKey::Disb(request_id);
        let mut record: Disbursement = env
            .storage()
            .persistent()
            .get(&disb_key)
            .ok_or(Error::RequestNotFound)?;
        if record.status != DisbursementStatus::Pending {
            return Err(Error::NotPending);
        }

        let approval_key = DataKey::Approved(request_id, signer.clone());
        if env.storage().persistent().has(&approval_key) {
            return Err(Error::AlreadyApproved);
        }
        env.storage().persistent().set(&approval_key, &true);
        env.storage()
            .persistent()
            .extend_ttl(&approval_key, TTL_THRESHOLD, TTL_EXTEND_TO);

        record.approvals = record.approvals.checked_add(1).ok_or(Error::InvalidInput)?;
        put_disbursement(&env, &record);
        bump_instance(&env);

        DisbursementApproved {
            id: request_id,
            signer,
            approvals: record.approvals,
            threshold: fund.threshold,
        }
        .publish(&env);
        Ok(record.approvals)
    }

    /// Execute an approved disbursement. Permissionless once the on-chain
    /// approval threshold is met — the rule, not the caller, releases funds.
    pub fn execute_disbursement(env: Env, request_id: u64) -> Result<Disbursement, Error> {
        let fund = read_fund(&env)?;
        let disb_key = DataKey::Disb(request_id);
        let mut record: Disbursement = env
            .storage()
            .persistent()
            .get(&disb_key)
            .ok_or(Error::RequestNotFound)?;
        if record.status != DisbursementStatus::Pending {
            return Err(Error::NotPending);
        }
        if record.approvals < fund.threshold {
            return Err(Error::ThresholdNotMet);
        }

        let token = token::TokenClient::new(&env, &fund.token);
        let balance = token.balance(&env.current_contract_address());
        if balance < record.amount {
            return Err(Error::InsufficientBalance);
        }

        // Effects first (checks-effects-interactions): flip the state, release
        // the reservation, clear the dedupe fingerprint, then transfer.
        record.status = DisbursementStatus::Paid;
        record.executed_at = env.ledger().timestamp();
        put_disbursement(&env, &record);

        let reserved = get_instance_i128(&env, &DataKey::Reserved);
        set_instance_i128(
            &env,
            &DataKey::Reserved,
            reserved
                .checked_sub(record.amount)
                .ok_or(Error::InvalidAmount)?,
        );
        let total_paid = get_instance_i128(&env, &DataKey::TotalPaid)
            .checked_add(record.amount)
            .ok_or(Error::InvalidAmount)?;
        set_instance_i128(&env, &DataKey::TotalPaid, total_paid);

        let dedupe = dedupe_key(&record.recipient, record.amount, &record.resolution_ref);
        env.storage().persistent().remove(&dedupe);
        bump_instance(&env);

        // Interaction: a failed transfer reverts the whole invocation, so a
        // request is never marked Paid unless the tokens actually moved.
        token.transfer(
            &env.current_contract_address(),
            &record.recipient,
            &record.amount,
        );

        DisbursementPaid {
            id: request_id,
            recipient: record.recipient.clone(),
            amount: record.amount,
            executed_at: record.executed_at,
        }
        .publish(&env);
        Ok(record)
    }

    /// Cancel a pending request and release its reservation.
    /// Policy: only the fund administrator may cancel, and only while the
    /// request is Pending (executed requests can never be undone).
    pub fn cancel_disbursement(env: Env, caller: Address, request_id: u64) -> Result<(), Error> {
        let fund = read_fund(&env)?;
        caller.require_auth();
        if caller != fund.admin {
            return Err(Error::CancellationNotAllowed);
        }
        let disb_key = DataKey::Disb(request_id);
        let mut record: Disbursement = env
            .storage()
            .persistent()
            .get(&disb_key)
            .ok_or(Error::RequestNotFound)?;
        if record.status != DisbursementStatus::Pending {
            return Err(Error::NotPending);
        }

        record.status = DisbursementStatus::Cancelled;
        put_disbursement(&env, &record);

        let reserved = get_instance_i128(&env, &DataKey::Reserved);
        set_instance_i128(
            &env,
            &DataKey::Reserved,
            reserved
                .checked_sub(record.amount)
                .ok_or(Error::InvalidAmount)?,
        );
        let dedupe = dedupe_key(&record.recipient, record.amount, &record.resolution_ref);
        env.storage().persistent().remove(&dedupe);
        bump_instance(&env);

        DisbursementCancelled {
            id: request_id,
            caller,
            amount: record.amount,
        }
        .publish(&env);
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Views (read-only; no authorization; no state changes)
    // ---------------------------------------------------------------------

    pub fn get_fund(env: Env) -> Result<FundConfig, Error> {
        read_fund(&env)
    }

    pub fn get_signatories(env: Env) -> Result<Vec<Address>, Error> {
        Ok(read_fund(&env)?.signatories)
    }

    /// Live token balance held by the contract (from the token contract).
    pub fn get_balance(env: Env) -> Result<i128, Error> {
        let fund = read_fund(&env)?;
        let token = token::TokenClient::new(&env, &fund.token);
        Ok(token.balance(&env.current_contract_address()))
    }

    pub fn get_stats(env: Env) -> Result<FundStats, Error> {
        let fund = read_fund(&env)?;
        let token = token::TokenClient::new(&env, &fund.token);
        let token_balance = token.balance(&env.current_contract_address());
        let reserved = get_instance_i128(&env, &DataKey::Reserved);
        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::DisbCount)
            .unwrap_or(0);
        let mut pending_count: u32 = 0;
        let mut paid_count: u32 = 0;
        for id in 1..=count {
            if let Some(d) = env
                .storage()
                .persistent()
                .get::<DataKey, Disbursement>(&DataKey::Disb(id))
            {
                match d.status {
                    DisbursementStatus::Pending => pending_count += 1,
                    DisbursementStatus::Paid => paid_count += 1,
                    DisbursementStatus::Cancelled => {}
                }
            }
        }
        Ok(FundStats {
            token_balance,
            total_deposited: get_instance_i128(&env, &DataKey::TotalDeposited),
            total_paid: get_instance_i128(&env, &DataKey::TotalPaid),
            reserved,
            available: token_balance - reserved,
            disbursement_count: count,
            pending_count,
            paid_count,
        })
    }

    pub fn get_disbursement(env: Env, id: u64) -> Result<Disbursement, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Disb(id))
            .ok_or(Error::RequestNotFound)
    }

    /// Page through disbursements: up to `limit` (clamped to 1..=50) records
    /// starting at `start_id` (>= 1).
    pub fn list_disbursements(
        env: Env,
        start_id: u64,
        limit: u32,
    ) -> Result<Vec<Disbursement>, Error> {
        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::DisbCount)
            .unwrap_or(0);
        let limit = if limit == 0 {
            1
        } else if limit > MAX_LIST_LIMIT {
            MAX_LIST_LIMIT
        } else {
            limit
        };
        let mut out = Vec::new(&env);
        if start_id == 0 {
            return Ok(out);
        }
        let mut id = start_id;
        let mut taken: u32 = 0;
        while id <= count && taken < limit {
            if let Some(d) = env
                .storage()
                .persistent()
                .get::<DataKey, Disbursement>(&DataKey::Disb(id))
            {
                out.push_back(d);
            }
            id += 1;
            taken += 1;
        }
        Ok(out)
    }

    pub fn has_approved(env: Env, request_id: u64, signer: Address) -> bool {
        env.storage()
            .persistent()
            .has(&DataKey::Approved(request_id, signer))
    }

    /// Addresses of the designated signatories that have approved a request.
    pub fn get_approvals(env: Env, request_id: u64) -> Result<Vec<Address>, Error> {
        let fund = read_fund(&env)?;
        let mut out = Vec::new(&env);
        for signer in fund.signatories.iter() {
            if env
                .storage()
                .persistent()
                .has(&DataKey::Approved(request_id, signer.clone()))
            {
                out.push_back(signer);
            }
        }
        Ok(out)
    }
}

#[cfg(test)]
mod test;
