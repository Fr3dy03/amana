#![no_std]
//! AMANA community fund contract — multi-asset edition.
//!
//! One contract manages one fund holding several *approved* SEP-41 assets
//! (Stellar Asset Contracts). The allowlist is fixed at `initialize`
//! (immutable); every asset is identified by its SAC contract address, never
//! by display code. Balances, reservations and totals are tracked per asset —
//! no conversion or netting of any kind. Signatory approval rules are
//! identical for every approved asset.
//!
//! Spec: `docs/CONTRACT_SPECIFICATION.md`, `docs/MULTI_ASSET_ARCHITECTURE.md`.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Env,
    String, Symbol, Val, Vec,
};

pub const MAX_SIGNATORIES: u32 = 10;
pub const MAX_ASSETS: u32 = 4;
pub const MAX_FUND_ID_LEN: u32 = 64;
pub const MAX_PURPOSE_LEN: u32 = 200;
pub const MAX_RESOLUTION_LEN: u32 = 64;
pub const MAX_LIST_LIMIT: u32 = 50;

/// Storage TTL management (ledger close ~5 s; 1 day ≈ 17,280 ledgers).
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
    /// Structural asset-list problem (empty, duplicates or too many entries).
    InvalidAssets = 18,
    /// Asset contract address is not on the fund's approved allowlist.
    AssetNotApproved = 19,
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
    /// Approved asset SAC addresses (immutable after initialization).
    pub assets: Vec<Address>,
    pub threshold: u32,
    pub signatories: Vec<Address>,
    pub initialized_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Disbursement {
    pub id: u64,
    /// SAC address of the asset this request is denominated in.
    /// Immutable: fixed at creation and never editable.
    pub asset: Address,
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

/// Per-asset accounting snapshot (all base units of `asset`).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AssetStats {
    pub asset: Address,
    /// Live token balance held by the contract (SAC `balance`).
    pub token_balance: i128,
    pub total_deposited: i128,
    pub total_paid: i128,
    pub reserved: i128,
    pub available: i128,
    pub pending_count: u32,
    pub paid_count: u32,
}

/// Storage keys. Instance: Fund, DisbCount. Persistent: records, approvals,
/// signatory + asset registry, per-asset counters, dedupe fingerprints.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Fund,
    DisbCount,
    Disb(u64),
    Approved(u64, Address),
    Signatory(Address),
    AllowedAsset(Address),
    Dedupe(Address, Address, i128, String),
    TotalDeposited(Address),
    TotalPaid(Address),
    Reserved(Address),
}

// ---------------------------------------------------------------------------
// Contract events (`#[contractevent]`): topic 0 is the snake_case struct name,
// `#[topic]` fields follow; the rest form the data map.
// ---------------------------------------------------------------------------

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FundInitialized {
    #[topic]
    pub admin: Address,
    pub threshold: u32,
    pub fund_id: String,
    pub assets: Vec<Address>,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Deposit {
    #[topic]
    pub asset: Address,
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
    pub asset: Address,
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
    pub asset: Address,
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
    pub asset: Address,
    pub amount: i128,
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

fn get_counter(env: &Env, key: &DataKey) -> i128 {
    env.storage().instance().get(key).unwrap_or(0)
}

fn set_counter(env: &Env, key: &DataKey, value: i128) {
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

/// The asset must be on the fund's approved allowlist (by SAC address).
fn require_asset(env: &Env, asset: &Address) -> Result<(), Error> {
    if env
        .storage()
        .persistent()
        .has(&DataKey::AllowedAsset(asset.clone()))
    {
        Ok(())
    } else {
        Err(Error::AssetNotApproved)
    }
}

fn dedupe_key(
    asset: &Address,
    recipient: &Address,
    amount: i128,
    resolution_ref: &String,
) -> DataKey {
    DataKey::Dedupe(
        asset.clone(),
        recipient.clone(),
        amount,
        resolution_ref.clone(),
    )
}

#[contract]
pub struct AmanaFund;

#[contractimpl]
impl AmanaFund {
    /// Initialize the fund: fixed admin, **immutable approved asset list**
    /// (SAC addresses), signatories and threshold. Callable exactly once;
    /// requires the admin's authorization.
    pub fn initialize(
        env: Env,
        admin: Address,
        assets: Vec<Address>,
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
        let na = assets.len();
        if na == 0 || na > MAX_ASSETS {
            return Err(Error::InvalidAssets);
        }
        for i in 0..na {
            let a = assets.get_unchecked(i);
            for j in (i + 1)..na {
                if a == assets.get_unchecked(j) {
                    return Err(Error::InvalidAssets);
                }
            }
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
        // Probe every asset: each must answer SEP-41 `decimals()`.
        for i in 0..na {
            let asset = assets.get_unchecked(i);
            let probe = env.try_invoke_contract::<u32, soroban_sdk::Error>(
                &asset,
                &Symbol::new(&env, "decimals"),
                Vec::<Val>::new(&env),
            );
            if !matches!(probe, Ok(Ok(_))) {
                return Err(Error::InvalidToken);
            }
        }

        for i in 0..n {
            let signer = signatories.get_unchecked(i);
            let key = DataKey::Signatory(signer);
            env.storage().persistent().set(&key, &true);
            env.storage()
                .persistent()
                .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
        }
        for i in 0..na {
            let asset = assets.get_unchecked(i);
            let key = DataKey::AllowedAsset(asset);
            env.storage().persistent().set(&key, &true);
            env.storage()
                .persistent()
                .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
        }

        let fund = FundConfig {
            fund_id: fund_id.clone(),
            admin: admin.clone(),
            assets: assets.clone(),
            threshold,
            signatories,
            initialized_at: env.ledger().timestamp(),
        };
        env.storage().instance().set(&DataKey::Fund, &fund);
        env.storage().instance().set(&DataKey::DisbCount, &0u64);
        bump_instance(&env);

        FundInitialized {
            admin,
            threshold,
            fund_id,
            assets,
        }
        .publish(&env);
        Ok(())
    }

    /// Pull `amount` of the approved `asset` from `from` into the contract.
    /// Permissionless: any address may fund the community fund.
    /// Returns the asset's new cumulative deposited total.
    pub fn deposit(env: Env, asset: Address, from: Address, amount: i128) -> Result<i128, Error> {
        let _fund = read_fund(&env)?;
        require_asset(&env, &asset)?;
        from.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let token = token::TokenClient::new(&env, &asset);
        token.transfer(&from, env.current_contract_address(), &amount);

        let key = DataKey::TotalDeposited(asset.clone());
        let total = get_counter(&env, &key)
            .checked_add(amount)
            .ok_or(Error::InvalidAmount)?;
        set_counter(&env, &key, total);
        bump_instance(&env);

        Deposit {
            asset,
            from,
            amount,
            total_deposited: total,
        }
        .publish(&env);
        Ok(total)
    }

    /// Create a disbursement request in an approved asset. Only the fund
    /// administrator may create requests. The amount is reserved against the
    /// **same asset's** available balance. The asset is immutable afterwards.
    pub fn create_disbursement(
        env: Env,
        creator: Address,
        asset: Address,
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
        require_asset(&env, &asset)?;
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        if recipient == env.current_contract_address() {
            return Err(Error::InvalidRecipient);
        }
        check_text(&purpose, MAX_PURPOSE_LEN)?;
        check_text(&resolution_ref, MAX_RESOLUTION_LEN)?;

        let token = token::TokenClient::new(&env, &asset);
        let balance = token.balance(&env.current_contract_address());
        let reserved = get_counter(&env, &DataKey::Reserved(asset.clone()));
        let available = balance
            .checked_sub(reserved)
            .ok_or(Error::InsufficientAvailable)?;
        if amount > available {
            return Err(Error::InsufficientAvailable);
        }

        // Reject an identical pending request in the same asset.
        let dedupe = dedupe_key(&asset, &recipient, amount, &resolution_ref);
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
            asset: asset.clone(),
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
        set_counter(&env, &DataKey::Reserved(asset.clone()), reserved);
        bump_instance(&env);

        DisbursementCreated {
            id,
            asset,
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
    /// Shared rules across every asset: each signatory authorizes their own
    /// transaction; duplicates and non-signatories are rejected.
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

    /// Execute an approved disbursement in the **request's own asset**.
    /// Permissionless once the on-chain approval threshold is met.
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
        // Defensive: the allowlist is immutable, so this always holds for
        // stored requests — re-checked to keep the gate explicit.
        require_asset(&env, &record.asset)?;

        let token = token::TokenClient::new(&env, &record.asset);
        let balance = token.balance(&env.current_contract_address());
        if balance < record.amount {
            return Err(Error::InsufficientBalance);
        }

        // Effects first (checks-effects-interactions) in the request's asset.
        record.status = DisbursementStatus::Paid;
        record.executed_at = env.ledger().timestamp();
        put_disbursement(&env, &record);

        let reserved_key = DataKey::Reserved(record.asset.clone());
        let reserved = get_counter(&env, &reserved_key);
        set_counter(
            &env,
            &reserved_key,
            reserved
                .checked_sub(record.amount)
                .ok_or(Error::InvalidAmount)?,
        );
        let paid_key = DataKey::TotalPaid(record.asset.clone());
        let total_paid = get_counter(&env, &paid_key)
            .checked_add(record.amount)
            .ok_or(Error::InvalidAmount)?;
        set_counter(&env, &paid_key, total_paid);

        let dedupe = dedupe_key(
            &record.asset,
            &record.recipient,
            record.amount,
            &record.resolution_ref,
        );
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
            asset: record.asset.clone(),
            amount: record.amount,
            executed_at: record.executed_at,
        }
        .publish(&env);
        Ok(record)
    }

    /// Cancel a pending request and release its reservation in its own asset.
    /// Policy: only the fund administrator, and only while the request is
    /// Pending (executed requests can never be undone).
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

        let reserved_key = DataKey::Reserved(record.asset.clone());
        let reserved = get_counter(&env, &reserved_key);
        set_counter(
            &env,
            &reserved_key,
            reserved
                .checked_sub(record.amount)
                .ok_or(Error::InvalidAmount)?,
        );
        let dedupe = dedupe_key(
            &record.asset,
            &record.recipient,
            record.amount,
            &record.resolution_ref,
        );
        env.storage().persistent().remove(&dedupe);
        bump_instance(&env);

        DisbursementCancelled {
            id: request_id,
            caller,
            asset: record.asset.clone(),
            amount: record.amount,
        }
        .publish(&env);
        Ok(())
    }
}

#[contractimpl]
impl AmanaFund {
    // ---------------------------------------------------------------------
    // Views (read-only; no authorization; no state changes)
    // ---------------------------------------------------------------------

    pub fn get_fund(env: Env) -> Result<FundConfig, Error> {
        read_fund(&env)
    }

    /// Approved asset SAC addresses (immutable allowlist).
    pub fn get_assets(env: Env) -> Result<Vec<Address>, Error> {
        Ok(read_fund(&env)?.assets)
    }

    pub fn get_signatories(env: Env) -> Result<Vec<Address>, Error> {
        Ok(read_fund(&env)?.signatories)
    }

    /// Live balance of one approved asset held by the contract.
    pub fn get_balance(env: Env, asset: Address) -> Result<i128, Error> {
        let _fund = read_fund(&env)?;
        require_asset(&env, &asset)?;
        let token = token::TokenClient::new(&env, &asset);
        Ok(token.balance(&env.current_contract_address()))
    }

    /// Per-asset accounting snapshot. All values in the asset's base units.
    pub fn get_asset_stats(env: Env, asset: Address) -> Result<AssetStats, Error> {
        let fund = read_fund(&env)?;
        require_asset(&env, &asset)?;
        Ok(build_asset_stats(&env, &fund, &asset))
    }

    /// Accounting snapshots for **every** approved asset (one entry each).
    /// No combined totals: assets are never summed together.
    pub fn get_stats(env: Env) -> Result<Vec<AssetStats>, Error> {
        let fund = read_fund(&env)?;
        let mut out = Vec::new(&env);
        for asset in fund.assets.iter() {
            out.push_back(build_asset_stats(&env, &fund, &asset));
        }
        Ok(out)
    }

    pub fn get_disbursement(env: Env, id: u64) -> Result<Disbursement, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Disb(id))
            .ok_or(Error::RequestNotFound)
    }

    /// Page through disbursements: up to `limit` (clamped to 1..=50) records
    /// starting at `start_id` (>= 1). Each record carries its asset address.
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

fn build_asset_stats(env: &Env, _fund: &FundConfig, asset: &Address) -> AssetStats {
    let token = token::TokenClient::new(env, asset);
    let token_balance = token.balance(&env.current_contract_address());
    let reserved = get_counter(env, &DataKey::Reserved(asset.clone()));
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
            if d.asset != *asset {
                continue;
            }
            match d.status {
                DisbursementStatus::Pending => pending_count += 1,
                DisbursementStatus::Paid => paid_count += 1,
                DisbursementStatus::Cancelled => {}
            }
        }
    }
    AssetStats {
        asset: asset.clone(),
        token_balance,
        total_deposited: get_counter(env, &DataKey::TotalDeposited(asset.clone())),
        total_paid: get_counter(env, &DataKey::TotalPaid(asset.clone())),
        reserved,
        available: token_balance - reserved,
        pending_count,
        paid_count,
    }
}

#[cfg(test)]
mod test;
