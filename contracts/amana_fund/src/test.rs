#![cfg(test)]

use super::*;
use soroban_sdk::testutils::{Address as _, Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{vec, IntoVal};

/// 1 USDC in base units (7 decimals).
const ONE_USDC: i128 = 10_000_000;
/// Demo-scale amounts: 1,000 USDC fund, 250 USDC request.
const FUND_AMOUNT: i128 = 1_000 * ONE_USDC;
const REQUEST_AMOUNT: i128 = 250 * ONE_USDC;

fn text(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

struct Setup {
    env: Env,
    contract_id: Address,
    token_id: Address,
    admin: Address,
    s1: Address,
    s2: Address,
    s3: Address,
    recipient: Address,
    other: Address,
}

impl Setup {
    fn client(&self) -> AmanaFundClient<'_> {
        AmanaFundClient::new(&self.env, &self.contract_id)
    }
    fn token(&self) -> token::TokenClient<'_> {
        token::TokenClient::new(&self.env, &self.token_id)
    }
    fn token_admin(&self) -> token::StellarAssetClient<'_> {
        token::StellarAssetClient::new(&self.env, &self.token_id)
    }
    /// Mint `amount` to the admin and deposit it into the fund.
    fn fund(&self, amount: i128) {
        self.token_admin().mint(&self.admin, &amount);
        self.client().deposit(&self.admin, &amount);
    }
    /// Create the standard "Borehole Pump Repair" request (250 USDC, Water).
    fn create_default(&self) -> u64 {
        self.client().create_disbursement(
            &self.admin,
            &self.recipient,
            &REQUEST_AMOUNT,
            &Category::Water,
            &text(&self.env, "Borehole Pump Repair"),
            &text(&self.env, "MBCF-RES-001"),
        )
    }
}

/// Standard fixture: initialized fund with 3 signatories, threshold 2.
fn setup() -> Setup {
    let env = Env::default();
    env.mock_all_auths();
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);
    let s3 = Address::generate(&env);
    let recipient = Address::generate(&env);
    let other = Address::generate(&env);

    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    client.initialize(
        &admin,
        &token_id,
        &text(&env, "MBCF-TEST-001"),
        &vec![&env, s1.clone(), s2.clone(), s3.clone()],
        &2u32,
    );
    Setup {
        env,
        contract_id,
        token_id,
        admin,
        s1,
        s2,
        s3,
        recipient,
        other,
    }
}

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------

#[test]
fn init_valid_succeeds_and_persists_fund() {
    let st = setup();
    let fund = st.client().get_fund();
    assert_eq!(fund.fund_id, text(&st.env, "MBCF-TEST-001"));
    assert_eq!(fund.admin, st.admin);
    assert_eq!(fund.token, st.token_id);
    assert_eq!(fund.threshold, 2);
    assert_eq!(fund.signatories.len(), 3);
    assert_eq!(fund.signatories.get(0).unwrap(), st.s1);
    let signers = st.client().get_signatories();
    assert_eq!(signers.len(), 3);
}

#[test]
fn init_requires_admin_authorization() {
    let env = Env::default(); // no mock calls: auth is strictly enforced
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);

    let res = client.try_initialize(
        &admin,
        &token_id,
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert!(res.is_err(), "initialize without admin auth must fail");
    // Nothing was stored.
    assert!(client.try_get_fund().is_err());
}

#[test]
fn init_rejects_reinitialization() {
    let st = setup();
    let res = st.client().try_initialize(
        &st.admin,
        &st.token_id,
        &text(&st.env, "OTHER"),
        &vec![&st.env, st.s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::AlreadyInitialized)));
}

#[test]
fn init_rejects_invalid_threshold() {
    let env = Env::default();
    env.mock_all_auths();
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);

    let res = client.try_initialize(
        &admin,
        &token_id,
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &0u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidThreshold)));

    let res = client.try_initialize(
        &admin,
        &token_id,
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &2u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidThreshold)));
}

#[test]
fn init_rejects_duplicate_empty_and_non_token() {
    let env = Env::default();
    env.mock_all_auths();
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);

    // empty signatory list
    let res = client.try_initialize(
        &admin,
        &token_id,
        &text(&env, "F"),
        &Vec::<Address>::new(&env),
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidSignatories)));

    // duplicate signatories
    let res = client.try_initialize(
        &admin,
        &token_id,
        &text(&env, "F"),
        &vec![&env, s1.clone(), s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidSignatories)));

    // a random account address is not a token contract
    let res = client.try_initialize(
        &admin,
        &Address::generate(&env),
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidToken)));
}

// ---------------------------------------------------------------------------
// Deposits
// ---------------------------------------------------------------------------

#[test]
fn deposit_success_moves_tokens_and_tracks_totals() {
    let st = setup();
    st.token_admin().mint(&st.admin, &FUND_AMOUNT);
    let total = st.client().deposit(&st.admin, &FUND_AMOUNT);
    assert_eq!(total, FUND_AMOUNT);
    assert_eq!(st.token().balance(&st.contract_id), FUND_AMOUNT);
    assert_eq!(st.token().balance(&st.admin), 0);
    let stats = st.client().get_stats();
    assert_eq!(stats.token_balance, FUND_AMOUNT);
    assert_eq!(stats.total_deposited, FUND_AMOUNT);
    assert_eq!(stats.reserved, 0);
    assert_eq!(stats.available, FUND_AMOUNT);

    st.token_admin().mint(&st.admin, &ONE_USDC);
    let total = st.client().deposit(&st.admin, &ONE_USDC);
    assert_eq!(total, FUND_AMOUNT + ONE_USDC);
    assert_eq!(st.token().balance(&st.contract_id), FUND_AMOUNT + ONE_USDC);
}

#[test]
fn deposit_requires_depositor_authorization() {
    let st = setup();
    st.token_admin().mint(&st.admin, &FUND_AMOUNT);
    st.env.mock_auths(&[]); // no auth entries at all
    let res = st.client().try_deposit(&st.admin, &FUND_AMOUNT);
    assert!(res.is_err(), "deposit without auth must fail");
    assert_eq!(st.token().balance(&st.contract_id), 0);
    st.env.mock_all_auths();
}

#[test]
fn deposit_rejects_zero_and_negative_amounts() {
    let st = setup();
    let res = st.client().try_deposit(&st.admin, &0);
    assert_eq!(res, Err(Ok(Error::InvalidAmount)));
    let res = st.client().try_deposit(&st.admin, &-ONE_USDC);
    assert_eq!(res, Err(Ok(Error::InvalidAmount)));
}

#[test]
fn deposit_fails_with_insufficient_account_balance() {
    let st = setup();
    let res = st.client().try_deposit(&st.admin, &ONE_USDC);
    assert!(res.is_err());
    assert_eq!(st.token().balance(&st.contract_id), 0);
    assert_eq!(st.client().get_stats().total_deposited, 0);
}

#[test]
fn deposit_before_initialization_fails() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let who = Address::generate(&env);
    let res = client.try_deposit(&who, &ONE_USDC);
    assert_eq!(res, Err(Ok(Error::NotInitialized)));
}

#[test]
fn deposit_from_any_donor_is_permissionless() {
    let st = setup();
    st.token_admin().mint(&st.other, &ONE_USDC);
    let total = st.client().deposit(&st.other, &ONE_USDC);
    assert_eq!(total, ONE_USDC);
    assert_eq!(st.token().balance(&st.contract_id), ONE_USDC);
    assert_eq!(st.token().balance(&st.other), 0);
}

// ---------------------------------------------------------------------------
// Disbursement creation
// ---------------------------------------------------------------------------

#[test]
fn create_success_reserves_funds_and_stores_request() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    st.env.ledger().with_mut(|l| l.timestamp = 1_700_000_000);

    let id = st.create_default();
    assert_eq!(id, 1);

    let d = st.client().get_disbursement(&id);
    assert_eq!(d.id, 1);
    assert_eq!(d.creator, st.admin);
    assert_eq!(d.recipient, st.recipient);
    assert_eq!(d.amount, REQUEST_AMOUNT);
    assert_eq!(d.category, Category::Water);
    assert_eq!(d.purpose, text(&st.env, "Borehole Pump Repair"));
    assert_eq!(d.resolution_ref, text(&st.env, "MBCF-RES-001"));
    assert_eq!(d.approvals, 0);
    assert_eq!(d.status, DisbursementStatus::Pending);
    assert_eq!(d.created_at, 1_700_000_000);
    assert_eq!(d.executed_at, 0);

    let stats = st.client().get_stats();
    assert_eq!(stats.reserved, REQUEST_AMOUNT);
    assert_eq!(stats.available, FUND_AMOUNT - REQUEST_AMOUNT);
    assert_eq!(stats.disbursement_count, 1);
    assert_eq!(stats.pending_count, 1);

    // Second request gets the next id.
    let id2 = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Education,
        &text(&st.env, "Pump gasket replacement"),
        &text(&st.env, "MBCF-RES-002"),
    );
    assert_eq!(id2, 2);
    assert_eq!(st.client().get_stats().reserved, REQUEST_AMOUNT + ONE_USDC);
}

#[test]
fn create_requires_admin_and_authorization() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    // Non-admin caller with auth (mock_all_auths is on) must be rejected.
    let res = st.client().try_create_disbursement(
        &st.other,
        &st.recipient,
        &REQUEST_AMOUNT,
        &Category::Water,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::Unauthorized)));

    // Admin without authorization must fail at the auth layer.
    st.env.mock_auths(&[]);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &REQUEST_AMOUNT,
        &Category::Water,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert!(res.is_err());
    st.env.mock_all_auths();
    // No request was created by either failed attempt.
    assert_eq!(st.client().get_stats().disbursement_count, 0);
}

#[test]
fn create_rejects_invalid_amount_recipient_and_strings() {
    let st = setup();
    st.fund(FUND_AMOUNT);

    // zero amount
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &0,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidAmount)));

    // recipient == the fund contract itself
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.contract_id,
        &ONE_USDC,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidRecipient)));

    // empty purpose
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Other,
        &text(&st.env, ""),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidInput)));

    // over-length purpose (201 chars)
    let long = "x".repeat(201);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Other,
        &String::from_str(&st.env, &long),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidInput)));
}

#[test]
fn create_rejects_amount_above_available_funds() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &(FUND_AMOUNT + 1),
        &Category::Water,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InsufficientAvailable)));
}

#[test]
fn create_rejects_duplicate_pending_request() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    // Identical (recipient, amount, resolution_ref) while pending is rejected.
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &REQUEST_AMOUNT,
        &Category::Water,
        &text(&st.env, "Borehole Pump Repair"),
        &text(&st.env, "MBCF-RES-001"),
    );
    assert_eq!(res, Err(Ok(Error::DuplicateRequest)));

    // Same resolution but different amount is a different request.
    let id2 = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Water,
        &text(&st.env, "Borehole Pump Repair - tranche 2"),
        &text(&st.env, "MBCF-RES-001"),
    );
    assert_eq!(id2, id + 1);
}

#[test]
fn create_allows_identical_request_after_cancel() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    st.client().cancel_disbursement(&st.admin, &id);
    // Fingerprint is cleared on cancel: the same request can be re-issued.
    let id2 = st.create_default();
    assert_eq!(id2, 2);
    assert_eq!(st.client().get_stats().reserved, REQUEST_AMOUNT);
}

// ---------------------------------------------------------------------------
// Approvals
// ---------------------------------------------------------------------------

#[test]
fn approve_first_then_threshold_and_records_are_per_request() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id1 = st.create_default();

    let approvals = st.client().approve_disbursement(&st.s1, &id1);
    assert_eq!(approvals, 1);
    let d = st.client().get_disbursement(&id1);
    assert_eq!(d.approvals, 1);
    assert_eq!(d.status, DisbursementStatus::Pending);
    assert!(st.client().has_approved(&id1, &st.s1));
    assert!(!st.client().has_approved(&id1, &st.s2));
    let approvers = st.client().get_approvals(&id1);
    assert_eq!(approvers.len(), 1);
    assert_eq!(approvers.get(0).unwrap(), st.s1);

    // A different request is unaffected by the first approval.
    let id2 = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Water,
        &text(&st.env, "Another purchase"),
        &text(&st.env, "MBCF-RES-002"),
    );
    assert_eq!(st.client().get_disbursement(&id2).approvals, 0);
    assert!(!st.client().has_approved(&id2, &st.s1));

    // The same signer may approve a different request.
    assert_eq!(st.client().approve_disbursement(&st.s1, &id2), 1);

    // Second signer reaches threshold on request 1.
    let approvals = st.client().approve_disbursement(&st.s2, &id1);
    assert_eq!(approvals, 2);
    let approvers = st.client().get_approvals(&id1);
    assert_eq!(approvers.len(), 2);
    assert_eq!(approvers.get(0).unwrap(), st.s1);
    assert_eq!(approvers.get(1).unwrap(), st.s2);
}

#[test]
fn approve_rejects_non_signatory_duplicate_and_unknown() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();

    // `other` has valid auth (mock_all_auths) but is not a signatory.
    let res = st.client().try_approve_disbursement(&st.other, &id);
    assert_eq!(res, Err(Ok(Error::Unauthorized)));

    // First approval works; the same signer cannot approve twice.
    st.client().approve_disbursement(&st.s1, &id);
    let res = st.client().try_approve_disbursement(&st.s1, &id);
    assert_eq!(res, Err(Ok(Error::AlreadyApproved)));
    assert_eq!(st.client().get_disbursement(&id).approvals, 1);

    // Unknown request id.
    let res = st.client().try_approve_disbursement(&st.s1, &99);
    assert_eq!(res, Err(Ok(Error::RequestNotFound)));
}

#[test]
fn approve_third_signatory_allowed_beyond_threshold() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    st.client().approve_disbursement(&st.s1, &id);
    st.client().approve_disbursement(&st.s2, &id);
    // Threshold (2) is already reached; a third approval is still recorded.
    let approvals = st.client().approve_disbursement(&st.s3, &id);
    assert_eq!(approvals, 3);
}

// ---------------------------------------------------------------------------
// Execution
// ---------------------------------------------------------------------------

#[test]
fn execute_before_threshold_fails() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();

    let res = st.client().try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::ThresholdNotMet)));

    // 1 of 2 approvals — the mission's "unauthorized early execution" step.
    st.client().approve_disbursement(&st.s1, &id);
    let res = st.client().try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::ThresholdNotMet)));

    // Nothing moved, nothing changed.
    assert_eq!(st.token().balance(&st.recipient), 0);
    assert_eq!(st.token().balance(&st.contract_id), FUND_AMOUNT);
    let d = st.client().get_disbursement(&id);
    assert_eq!(d.status, DisbursementStatus::Pending);
    assert_eq!(d.executed_at, 0);
}

#[test]
fn execute_after_threshold_pays_recipient_exactly_once() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    st.client().approve_disbursement(&st.s1, &id);
    st.client().approve_disbursement(&st.s2, &id);

    st.env.ledger().with_mut(|l| l.timestamp = 1_700_100_000);
    let d = st.client().execute_disbursement(&id);

    assert_eq!(d.status, DisbursementStatus::Paid);
    assert_eq!(d.executed_at, 1_700_100_000);
    assert_eq!(
        st.client().get_disbursement(&id).status,
        DisbursementStatus::Paid
    );

    // Recipient got exactly the approved amount; contract balance dropped.
    assert_eq!(st.token().balance(&st.recipient), REQUEST_AMOUNT);
    assert_eq!(
        st.token().balance(&st.contract_id),
        FUND_AMOUNT - REQUEST_AMOUNT
    );

    // Reservation released; totals consistent (the demo's 750 USDC remain).
    let stats = st.client().get_stats();
    assert_eq!(stats.reserved, 0);
    assert_eq!(stats.total_paid, REQUEST_AMOUNT);
    assert_eq!(stats.token_balance, 750 * ONE_USDC);
    assert_eq!(stats.available, 750 * ONE_USDC);
    assert_eq!(stats.paid_count, 1);
    assert_eq!(stats.pending_count, 0);

    // Replay protection: a second execution fails and moves nothing.
    let res = st.client().try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::NotPending)));
    assert_eq!(st.token().balance(&st.recipient), REQUEST_AMOUNT);
    assert_eq!(st.token().balance(&st.contract_id), 750 * ONE_USDC);

    // Approval of an executed request fails.
    let res = st.client().try_approve_disbursement(&st.s3, &id);
    assert_eq!(res, Err(Ok(Error::NotPending)));
}

#[test]
fn execute_is_permissionless_and_needs_no_auth() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    st.client().approve_disbursement(&st.s1, &id);
    st.client().approve_disbursement(&st.s2, &id);

    // Drop every mocked auth: execution still succeeds because the rule,
    // not the caller, releases the funds.
    st.env.mock_auths(&[]);
    let d = st.client().execute_disbursement(&id);
    assert_eq!(d.status, DisbursementStatus::Paid);
    assert_eq!(st.token().balance(&st.recipient), REQUEST_AMOUNT);
    st.env.mock_all_auths();
}

#[test]
fn execute_unknown_and_cancelled_requests_fail() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let res = st.client().try_execute_disbursement(&42);
    assert_eq!(res, Err(Ok(Error::RequestNotFound)));

    let id = st.create_default();
    st.client().approve_disbursement(&st.s1, &id);
    st.client().cancel_disbursement(&st.admin, &id);
    let res = st.client().try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::NotPending)));
}

// ---------------------------------------------------------------------------
// Cancellation
// ---------------------------------------------------------------------------

#[test]
fn cancel_releases_reservation_and_blocks_actions() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    assert_eq!(st.client().get_stats().reserved, REQUEST_AMOUNT);

    st.client().cancel_disbursement(&st.admin, &id);
    let d = st.client().get_disbursement(&id);
    assert_eq!(d.status, DisbursementStatus::Cancelled);

    let stats = st.client().get_stats();
    assert_eq!(stats.reserved, 0);
    assert_eq!(stats.available, FUND_AMOUNT);
    assert_eq!(stats.pending_count, 0);

    // Cancelled requests cannot be approved or executed.
    let res = st.client().try_approve_disbursement(&st.s1, &id);
    assert_eq!(res, Err(Ok(Error::NotPending)));
    let res = st.client().try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::NotPending)));
}

#[test]
fn cancel_requires_admin_and_pending_status() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();

    // Non-admin can never cancel, even with valid own auth.
    let res = st.client().try_cancel_disbursement(&st.s1, &id);
    assert_eq!(res, Err(Ok(Error::CancellationNotAllowed)));

    // Admin can cancel after sign-offs too (cancel never moves funds).
    st.client().approve_disbursement(&st.s1, &id);
    st.client().cancel_disbursement(&st.admin, &id);
    assert_eq!(
        st.client().get_disbursement(&id).status,
        DisbursementStatus::Cancelled
    );

    // Cancelling twice fails.
    let res = st.client().try_cancel_disbursement(&st.admin, &id);
    assert_eq!(res, Err(Ok(Error::NotPending)));

    // A paid request can never be cancelled.
    let id2 = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF-2"),
    );
    st.client().approve_disbursement(&st.s1, &id2);
    st.client().approve_disbursement(&st.s2, &id2);
    st.client().execute_disbursement(&id2);
    let res = st.client().try_cancel_disbursement(&st.admin, &id2);
    assert_eq!(res, Err(Ok(Error::NotPending)));
}

// ---------------------------------------------------------------------------
// Accounting invariants
// ---------------------------------------------------------------------------

#[test]
fn pending_requests_cannot_overcommit_available_funds() {
    let st = setup();
    st.fund(FUND_AMOUNT); // 1,000 USDC

    // 600 reserved
    let a = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &(600 * ONE_USDC),
        &Category::Infrastructure,
        &text(&st.env, "A"),
        &text(&st.env, "R-A"),
    );
    // 500 more would exceed the remaining 400 available
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &(500 * ONE_USDC),
        &Category::Infrastructure,
        &text(&st.env, "B"),
        &text(&st.env, "R-B"),
    );
    assert_eq!(res, Err(Ok(Error::InsufficientAvailable)));

    // Exactly the remainder is fine.
    let b = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &(400 * ONE_USDC),
        &Category::Infrastructure,
        &text(&st.env, "B"),
        &text(&st.env, "R-B"),
    );
    let stats = st.client().get_stats();
    assert_eq!(stats.reserved, FUND_AMOUNT);
    assert_eq!(stats.available, 0);

    // Nothing left to promise.
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &1,
        &Category::Infrastructure,
        &text(&st.env, "C"),
        &text(&st.env, "R-C"),
    );
    assert_eq!(res, Err(Ok(Error::InsufficientAvailable)));

    // Cancelling `a` frees 600 for a new request.
    st.client().cancel_disbursement(&st.admin, &a);
    assert_eq!(st.client().get_stats().reserved, 400 * ONE_USDC);
    let c = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &(600 * ONE_USDC),
        &Category::Infrastructure,
        &text(&st.env, "C"),
        &text(&st.env, "R-C"),
    );
    assert_eq!(st.client().get_stats().reserved, FUND_AMOUNT);

    // Executing `b` (needs 2 approvals) releases its reservation and pays out.
    st.client().approve_disbursement(&st.s1, &b);
    st.client().approve_disbursement(&st.s2, &b);
    st.client().execute_disbursement(&b);
    let stats = st.client().get_stats();
    assert_eq!(stats.token_balance, 600 * ONE_USDC);
    assert_eq!(stats.reserved, 600 * ONE_USDC);
    assert_eq!(stats.available, 0);
    assert_eq!(stats.total_paid, 400 * ONE_USDC);
    assert_eq!(st.token().balance(&st.recipient), 400 * ONE_USDC);
    assert!(st.client().get_disbursement(&c).approvals == 0);
}

#[test]
fn invariant_holds_across_deposit_request_pay_cancel_mix() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    // Another donor adds 120 USDC.
    st.token_admin().mint(&st.other, &(120 * ONE_USDC));
    st.client().deposit(&st.other, &(120 * ONE_USDC));

    let check_invariant = |st: &Setup| {
        let stats = st.client().get_stats();
        assert_eq!(stats.available, stats.token_balance - stats.reserved);
        assert!(stats.reserved >= 0);
        assert!(stats.token_balance >= stats.reserved);
        assert_eq!(stats.token_balance, st.token().balance(&st.contract_id));
        stats
    };

    check_invariant(&st);

    let r1 = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &(500 * ONE_USDC),
        &Category::Water,
        &text(&st.env, "R1"),
        &text(&st.env, "REF-1"),
    );
    check_invariant(&st);

    let r2 = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &(300 * ONE_USDC),
        &Category::Water,
        &text(&st.env, "R2"),
        &text(&st.env, "REF-2"),
    );
    check_invariant(&st);

    // Execute r1
    st.client().approve_disbursement(&st.s1, &r1);
    st.client().approve_disbursement(&st.s3, &r1);
    st.client().execute_disbursement(&r1);
    let s = check_invariant(&st);
    assert_eq!(s.token_balance, 620 * ONE_USDC);
    assert_eq!(s.reserved, 300 * ONE_USDC);

    // Cancel r2
    st.client().cancel_disbursement(&st.admin, &r2);
    let s = check_invariant(&st);
    assert_eq!(s.reserved, 0);
    assert_eq!(s.token_balance, 620 * ONE_USDC);
    assert_eq!(s.available, 620 * ONE_USDC);
    assert_eq!(s.total_deposited, 1120 * ONE_USDC);
    assert_eq!(s.total_paid, 500 * ONE_USDC);
    assert_eq!(st.token().balance(&st.recipient), 500 * ONE_USDC);

    // Over-length resolution reference is rejected (65 chars > 64).
    let long_ref = "R".repeat(65);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Water,
        &text(&st.env, "Purpose"),
        &String::from_str(&st.env, &long_ref),
    );
    assert_eq!(res, Err(Ok(Error::InvalidInput)));
}

// ---------------------------------------------------------------------------
// Exact authorization entries (non-permissive; auth trees must match exactly)
// ---------------------------------------------------------------------------

#[test]
fn exact_auth_approval_binds_signer_and_request_id() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();

    // Exact entry for s1 approving request `id`.
    st.env.mock_auths(&[MockAuth {
        address: &st.s1,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "approve_disbursement",
            args: (st.s1.clone(), id).into_val(&st.env),
            sub_invokes: &[],
        },
    }]);
    // s1 succeeds with the exact entry.
    assert_eq!(st.client().approve_disbursement(&st.s1, &id), 1);

    // s2 has no entry at all: fails at the auth layer.
    let res = st.client().try_approve_disbursement(&st.s2, &id);
    assert!(res.is_err());

    // Entry for s2 but with a different request id: fails.
    st.env.mock_auths(&[MockAuth {
        address: &st.s2,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "approve_disbursement",
            args: (st.s2.clone(), id + 100).into_val(&st.env),
            sub_invokes: &[],
        },
    }]);
    let res = st.client().try_approve_disbursement(&st.s2, &id);
    assert!(res.is_err());
    assert_eq!(st.client().get_disbursement(&id).approvals, 1);

    // Exact entry for s2 on the right request: succeeds, threshold reached.
    st.env.mock_auths(&[MockAuth {
        address: &st.s2,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "approve_disbursement",
            args: (st.s2.clone(), id).into_val(&st.env),
            sub_invokes: &[],
        },
    }]);
    assert_eq!(st.client().approve_disbursement(&st.s2, &id), 2);
}

#[test]
fn exact_auth_deposit_requires_depositor_and_transfer_subinvoke() {
    let st = setup();
    st.token_admin().mint(&st.admin, &FUND_AMOUNT);

    // Exact auth tree:
    // admin -> amana_fund.deposit(from, amount)
    //              -> token.transfer(from, fund_contract, amount)
    st.env.mock_auths(&[MockAuth {
        address: &st.admin,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "deposit",
            args: (st.admin.clone(), FUND_AMOUNT).into_val(&st.env),
            sub_invokes: &[MockAuthInvoke {
                contract: &st.token_id,
                fn_name: "transfer",
                args: (st.admin.clone(), st.contract_id.clone(), FUND_AMOUNT).into_val(&st.env),
                sub_invokes: &[],
            }],
        },
    }]);
    let total = st.client().deposit(&st.admin, &FUND_AMOUNT);
    assert_eq!(total, FUND_AMOUNT);
    assert_eq!(st.token().balance(&st.contract_id), FUND_AMOUNT);
}

#[test]
fn exact_auth_create_only_admin_and_exact_args() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let amount = REQUEST_AMOUNT;
    let purpose = text(&st.env, "Borehole Pump Repair");
    let reference = text(&st.env, "MBCF-RES-001");

    // A signatory's own auth on the exact call does not suffice: not admin.
    st.env.mock_auths(&[MockAuth {
        address: &st.s1,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "create_disbursement",
            args: (
                st.s1.clone(),
                st.recipient.clone(),
                amount,
                Category::Water,
                purpose.clone(),
                reference.clone(),
            )
                .into_val(&st.env),
            sub_invokes: &[],
        },
    }]);
    let res = st.client().try_create_disbursement(
        &st.s1,
        &st.recipient,
        &amount,
        &Category::Water,
        &purpose,
        &reference,
    );
    assert_eq!(res, Err(Ok(Error::Unauthorized)));
    assert_eq!(st.client().get_stats().disbursement_count, 0);

    // Admin auth with a mismatched amount fails at the auth layer.
    st.env.mock_auths(&[MockAuth {
        address: &st.admin,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "create_disbursement",
            args: (
                st.admin.clone(),
                st.recipient.clone(),
                amount + 1,
                Category::Water,
                purpose.clone(),
                reference.clone(),
            )
                .into_val(&st.env),
            sub_invokes: &[],
        },
    }]);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.recipient,
        &amount,
        &Category::Water,
        &purpose,
        &reference,
    );
    assert!(res.is_err());
    assert_eq!(st.client().get_stats().disbursement_count, 0);

    // Exact admin entry succeeds.
    st.env.mock_auths(&[MockAuth {
        address: &st.admin,
        invoke: &MockAuthInvoke {
            contract: &st.contract_id,
            fn_name: "create_disbursement",
            args: (
                st.admin.clone(),
                st.recipient.clone(),
                amount,
                Category::Water,
                purpose.clone(),
                reference.clone(),
            )
                .into_val(&st.env),
            sub_invokes: &[],
        },
    }]);
    let id = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &amount,
        &Category::Water,
        &purpose,
        &reference,
    );
    assert_eq!(id, 1);
}

#[test]
fn exact_auth_execute_needs_no_entry_at_all() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let id = st.create_default();
    st.client().approve_disbursement(&st.s1, &id);
    st.client().approve_disbursement(&st.s2, &id);

    // No mocked auths whatsoever: execute still succeeds (permissionless crank).
    st.env.mock_auths(&[]);
    let d = st.client().execute_disbursement(&id);
    assert_eq!(d.status, DisbursementStatus::Paid);
}

// ---------------------------------------------------------------------------
// Views and pagination
// ---------------------------------------------------------------------------

#[test]
fn list_disbursements_pages_correctly() {
    let st = setup();
    st.fund(FUND_AMOUNT);
    let a = st.create_default();
    let b = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Other,
        &text(&st.env, "B"),
        &text(&st.env, "REF-B"),
    );
    let c = st.client().create_disbursement(
        &st.admin,
        &st.recipient,
        &ONE_USDC,
        &Category::Other,
        &text(&st.env, "C"),
        &text(&st.env, "REF-C"),
    );

    let first = st.client().list_disbursements(&1, &2);
    assert_eq!(first.len(), 2);
    assert_eq!(first.get(0).unwrap().id, a);
    assert_eq!(first.get(1).unwrap().id, b);

    let rest = st.client().list_disbursements(&3, &50);
    assert_eq!(rest.len(), 1);
    assert_eq!(rest.get(0).unwrap().id, c);

    // limit 0 clamps to 1 record, still returning a real record.
    let one = st.client().list_disbursements(&1, &0);
    assert_eq!(one.len(), 1);

    // start beyond the count returns an empty page.
    let none = st.client().list_disbursements(&100, &10);
    assert_eq!(none.len(), 0);

    // unknown request id is a typed error.
    let res = st.client().try_get_disbursement(&999);
    assert_eq!(res, Err(Ok(Error::RequestNotFound)));
}

// ---------------------------------------------------------------------------
// Failed transfers revert atomically (real host rollback)
// ---------------------------------------------------------------------------

mod flaky {
    use super::*;
    use soroban_sdk::{contract, contractimpl, symbol_short};

    /// Test-only SEP-41-ish token whose `transfer` can be made to fail for a
    /// chosen recipient, to prove execution reverts atomically when the
    /// payment itself fails.
    #[contract]
    pub struct FlakyToken;

    #[contractimpl]
    impl FlakyToken {
        pub fn decimals(_env: Env) -> u32 {
            7
        }

        pub fn mint(env: Env, to: Address, amount: i128) {
            let bal: i128 = env.storage().persistent().get(&to).unwrap_or(0);
            env.storage().persistent().set(&to, &(bal + amount));
        }

        pub fn balance(env: Env, id: Address) -> i128 {
            env.storage().persistent().get(&id).unwrap_or(0)
        }

        pub fn set_bad(env: Env, bad: Address) {
            env.storage().instance().set(&symbol_short!("bad"), &bad);
        }

        pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
            from.require_auth();
            if let Some(bad) = env
                .storage()
                .instance()
                .get::<_, Address>(&symbol_short!("bad"))
            {
                if to == bad {
                    panic!("recipient rejected by token");
                }
            }
            let fb: i128 = env.storage().persistent().get(&from).unwrap_or(0);
            let tb: i128 = env.storage().persistent().get(&to).unwrap_or(0);
            env.storage().persistent().set(&from, &(fb - amount));
            env.storage().persistent().set(&to, &(tb + amount));
        }
    }
}

#[test]
fn failed_transfer_reverts_atomically_and_keeps_request_pending() {
    use flaky::{FlakyToken, FlakyTokenClient};

    let env = Env::default();
    env.mock_all_auths();
    let token_id = env.register(FlakyToken, ());
    let flaky = FlakyTokenClient::new(&env, &token_id);

    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);
    let recipient = Address::generate(&env);

    // The token rejects transfers to `recipient`.
    flaky.set_bad(&recipient);
    flaky.mint(&admin, &FUND_AMOUNT);

    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    client.initialize(
        &admin,
        &token_id,
        &text(&env, "MBCF-FLAKY"),
        &vec![&env, s1.clone(), s2.clone()],
        &2u32,
    );
    client.deposit(&admin, &FUND_AMOUNT);
    let id = client.create_disbursement(
        &admin,
        &recipient,
        &REQUEST_AMOUNT,
        &Category::Other,
        &text(&env, "Purpose"),
        &text(&env, "REF"),
    );
    client.approve_disbursement(&s1, &id);
    client.approve_disbursement(&s2, &id);

    // Execution fails inside the token transfer → whole invocation reverts.
    let res = client.try_execute_disbursement(&id);
    assert!(res.is_err());

    // No state was persisted: still Pending, reservation and totals intact.
    let d = client.get_disbursement(&id);
    assert_eq!(d.status, DisbursementStatus::Pending);
    assert_eq!(d.executed_at, 0);
    let stats = client.get_stats();
    assert_eq!(stats.reserved, REQUEST_AMOUNT);
    assert_eq!(stats.total_paid, 0);
    assert_eq!(stats.token_balance, FUND_AMOUNT);
    assert_eq!(stats.available, FUND_AMOUNT - REQUEST_AMOUNT);
    assert_eq!(flaky.balance(&contract_id), FUND_AMOUNT);
    assert_eq!(flaky.balance(&recipient), 0);

    // Fix the token behaviour; the same request now executes successfully.
    flaky.set_bad(&Address::generate(&env));
    let d = client.execute_disbursement(&id);
    assert_eq!(d.status, DisbursementStatus::Paid);
    assert_eq!(flaky.balance(&recipient), REQUEST_AMOUNT);
    assert_eq!(flaky.balance(&contract_id), FUND_AMOUNT - REQUEST_AMOUNT);
    assert_eq!(client.get_stats().total_paid, REQUEST_AMOUNT);
}
