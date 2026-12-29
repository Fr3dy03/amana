#![cfg(test)]

use super::*;
use soroban_sdk::testutils::{Address as _, Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{vec, IntoVal};

/// 1 unit in base units (7 decimals — verified for Testnet USDC/EURC).
const ONE: i128 = 10_000_000;
const USDC_DEPOSIT: i128 = 600 * ONE;
const EURC_DEPOSIT: i128 = 400 * ONE;
const USDC_REQUEST: i128 = 200 * ONE;
const EURC_REQUEST: i128 = 150 * ONE;

fn text(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

struct Setup {
    env: Env,
    contract_id: Address,
    usdc_id: Address,
    eurc_id: Address,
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
    fn usdc(&self) -> token::TokenClient<'_> {
        token::TokenClient::new(&self.env, &self.usdc_id)
    }
    fn eurc(&self) -> token::TokenClient<'_> {
        token::TokenClient::new(&self.env, &self.eurc_id)
    }
    fn usdc_admin(&self) -> token::StellarAssetClient<'_> {
        token::StellarAssetClient::new(&self.env, &self.usdc_id)
    }
    fn eurc_admin(&self) -> token::StellarAssetClient<'_> {
        token::StellarAssetClient::new(&self.env, &self.eurc_id)
    }
    fn fund_usdc(&self, amount: i128) {
        self.usdc_admin().mint(&self.admin, &amount);
        self.client().deposit(&self.usdc_id, &self.admin, &amount);
    }
    fn fund_eurc(&self, amount: i128) {
        self.eurc_admin().mint(&self.admin, &amount);
        self.client().deposit(&self.eurc_id, &self.admin, &amount);
    }
    /// 200 USDC "Borehole Pump Repair" request (MBCF-RES-001).
    fn create_usdc_default(&self) -> u64 {
        self.client().create_disbursement(
            &self.admin,
            &self.usdc_id,
            &self.recipient,
            &USDC_REQUEST,
            &Category::Water,
            &text(&self.env, "Borehole Pump Repair"),
            &text(&self.env, "MBCF-RES-001"),
        )
    }
    /// 150 EURC "Community Equipment" request (MBCF-RES-002).
    fn create_eurc_default(&self) -> u64 {
        self.client().create_disbursement(
            &self.admin,
            &self.eurc_id,
            &self.recipient,
            &EURC_REQUEST,
            &Category::Enterprise,
            &text(&self.env, "Community Equipment"),
            &text(&self.env, "MBCF-RES-002"),
        )
    }
    fn usdc_stats(&self) -> AssetStats {
        self.client().get_asset_stats(&self.usdc_id)
    }
    fn eurc_stats(&self) -> AssetStats {
        self.client().get_asset_stats(&self.eurc_id)
    }
}

fn register_sac(env: &Env) -> Address {
    let issuer = Address::generate(env);
    env.register_stellar_asset_contract_v2(issuer).address()
}

/// Standard fixture: fund initialized with [USDC mock, EURC mock], 3 signatories, threshold 2.
fn setup() -> Setup {
    let env = Env::default();
    env.mock_all_auths();
    let usdc_id = register_sac(&env);
    let eurc_id = register_sac(&env);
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
        &vec![&env, usdc_id.clone(), eurc_id.clone()],
        &text(&env, "MBCF-TEST-002"),
        &vec![&env, s1.clone(), s2.clone(), s3.clone()],
        &2u32,
    );
    Setup {
        env,
        contract_id,
        usdc_id,
        eurc_id,
        admin,
        s1,
        s2,
        s3,
        recipient,
        other,
    }
}

// ---------------------------------------------------------------------------
// Initialization and the approved-asset allowlist
// ---------------------------------------------------------------------------

#[test]
fn init_valid_registers_both_assets() {
    let st = setup();
    let fund = st.client().get_fund();
    assert_eq!(fund.fund_id, text(&st.env, "MBCF-TEST-002"));
    assert_eq!(fund.admin, st.admin);
    assert_eq!(fund.threshold, 2);
    assert_eq!(fund.signatories.len(), 3);
    assert_eq!(fund.assets.len(), 2);
    assert_eq!(fund.assets.get(0).unwrap(), st.usdc_id);
    assert_eq!(fund.assets.get(1).unwrap(), st.eurc_id);
    let assets = st.client().get_assets();
    assert_eq!(assets.len(), 2);
    // Both assets start at zero — independent, empty stats.
    let usdc = st.usdc_stats();
    let eurc = st.eurc_stats();
    assert_eq!(usdc.asset, st.usdc_id);
    assert_eq!(eurc.asset, st.eurc_id);
    assert_eq!(usdc.token_balance, 0);
    assert_eq!(eurc.token_balance, 0);
    for s in st.client().get_stats().iter() {
        assert_eq!(s.token_balance, 0);
        assert_eq!(s.reserved, 0);
    }
}

#[test]
fn init_requires_admin_authorization() {
    let env = Env::default();
    let usdc_id = register_sac(&env);
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let res = client.try_initialize(
        &admin,
        &vec![&env, usdc_id.clone()],
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert!(res.is_err(), "initialize without admin auth must fail");
    assert!(client.try_get_fund().is_err());
}

#[test]
fn init_rejects_reinitialization_and_bad_config() {
    let st = setup();
    let res = st.client().try_initialize(
        &st.admin,
        &vec![&st.env, st.usdc_id.clone()],
        &text(&st.env, "OTHER"),
        &vec![&st.env, st.s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::AlreadyInitialized)));

    let env = Env::default();
    env.mock_all_auths();
    let usdc_id = register_sac(&env);
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);

    // threshold 0 / > signatories
    let res = client.try_initialize(
        &admin,
        &vec![&env, usdc_id.clone()],
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &0u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidThreshold)));
    let res = client.try_initialize(
        &admin,
        &vec![&env, usdc_id.clone()],
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &2u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidThreshold)));

    // empty signatories, duplicate signatories
    let res = client.try_initialize(
        &admin,
        &vec![&env, usdc_id.clone()],
        &text(&env, "F"),
        &Vec::<Address>::new(&env),
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidSignatories)));
    let res = client.try_initialize(
        &admin,
        &vec![&env, usdc_id.clone()],
        &text(&env, "F"),
        &vec![&env, s1.clone(), s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidSignatories)));
}

#[test]
fn init_rejects_bad_asset_lists() {
    let env = Env::default();
    env.mock_all_auths();
    let a = register_sac(&env);
    let b = register_sac(&env);
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);

    // empty asset list
    let res = client.try_initialize(
        &admin,
        &Vec::<Address>::new(&env),
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidAssets)));

    // duplicate assets
    let res = client.try_initialize(
        &admin,
        &vec![&env, a.clone(), a.clone()],
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidAssets)));

    // too many assets (> MAX_ASSETS = 4)
    let res = client.try_initialize(
        &admin,
        &vec![
            &env,
            a.clone(),
            b.clone(),
            register_sac(&env),
            register_sac(&env),
            register_sac(&env),
        ],
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidAssets)));

    // an address that is not a token contract (probe fails)
    let bogus = Address::generate(&env);
    let res = client.try_initialize(
        &admin,
        &vec![&env, bogus],
        &text(&env, "F"),
        &vec![&env, s1.clone()],
        &1u32,
    );
    assert_eq!(res, Err(Ok(Error::InvalidToken)));
}

#[test]
fn uninitialized_fund_rejects_deposits() {
    let env = Env::default();
    env.mock_all_auths();
    let usdc_id = register_sac(&env);
    let contract_id = env.register(AmanaFund, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    let who = Address::generate(&env);
    let res = client.try_deposit(&usdc_id, &who, &ONE);
    assert_eq!(res, Err(Ok(Error::NotInitialized)));
}

// ---------------------------------------------------------------------------
// Deposits (per asset; allowlist enforced)
// ---------------------------------------------------------------------------

#[test]
fn deposit_usdc_and_eurc_update_independent_balances() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    // USDC only
    assert_eq!(st.usdc().balance(&st.contract_id), USDC_DEPOSIT);
    assert_eq!(st.eurc().balance(&st.contract_id), 0);
    let usdc = st.usdc_stats();
    assert_eq!(usdc.token_balance, USDC_DEPOSIT);
    assert_eq!(usdc.total_deposited, USDC_DEPOSIT);
    assert_eq!(usdc.reserved, 0);
    assert_eq!(usdc.available, USDC_DEPOSIT);
    assert_eq!(st.eurc_stats().token_balance, 0);

    // Then EURC — does not touch USDC accounting
    st.fund_eurc(EURC_DEPOSIT);
    assert_eq!(st.eurc().balance(&st.contract_id), EURC_DEPOSIT);
    let usdc2 = st.usdc_stats();
    let eurc2 = st.eurc_stats();
    assert_eq!(usdc2.token_balance, USDC_DEPOSIT);
    assert_eq!(usdc2.total_deposited, USDC_DEPOSIT);
    assert_eq!(eurc2.token_balance, EURC_DEPOSIT);
    assert_eq!(eurc2.total_deposited, EURC_DEPOSIT);
    // get_stats returns one snapshot per approved asset, never combined.
    let all = st.client().get_stats();
    assert_eq!(all.len(), 2);
}

#[test]
fn deposit_rejects_unapproved_asset() {
    let st = setup();
    // A real token contract that is NOT on the allowlist.
    let rogue_id = register_sac(&st.env);
    token::StellarAssetClient::new(&st.env, &rogue_id).mint(&st.admin, &ONE);
    let res = st.client().try_deposit(&rogue_id, &st.admin, &ONE);
    assert_eq!(res, Err(Ok(Error::AssetNotApproved)));
    // Stats for unapproved assets are refused too.
    let res = st.client().try_get_asset_stats(&rogue_id);
    assert_eq!(res, Err(Ok(Error::AssetNotApproved)));
    let res = st.client().try_get_balance(&rogue_id);
    assert_eq!(res, Err(Ok(Error::AssetNotApproved)));
}

#[test]
fn deposit_requires_depositor_authorization() {
    let st = setup();
    st.usdc_admin().mint(&st.admin, &USDC_DEPOSIT);
    st.env.mock_auths(&[]);
    let res = st.client().try_deposit(&st.usdc_id, &st.admin, &USDC_DEPOSIT);
    assert!(res.is_err(), "deposit without auth must fail");
    assert_eq!(st.usdc().balance(&st.contract_id), 0);
    st.env.mock_all_auths();
}

#[test]
fn deposit_rejects_zero_negative_and_insufficient() {
    let st = setup();
    let res = st.client().try_deposit(&st.usdc_id, &st.admin, &0);
    assert_eq!(res, Err(Ok(Error::InvalidAmount)));
    let res = st.client().try_deposit(&st.usdc_id, &st.admin, &-ONE);
    assert_eq!(res, Err(Ok(Error::InvalidAmount)));
    // no tokens minted
    let res = st.client().try_deposit(&st.usdc_id, &st.admin, &ONE);
    assert!(res.is_err());
    assert_eq!(st.usdc().balance(&st.contract_id), 0);
}

#[test]
fn deposit_from_any_donor_is_permissionless() {
    let st = setup();
    st.eurc_admin().mint(&st.other, &ONE);
    let total = st.client().deposit(&st.eurc_id, &st.other, &ONE);
    assert_eq!(total, ONE);
    assert_eq!(st.eurc().balance(&st.contract_id), ONE);
    assert_eq!(st.usdc().balance(&st.contract_id), 0);
}

#[test]
fn unattributed_direct_transfer_is_detectable() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    // A direct token transfer to the contract (not via deposit()).
    st.usdc_admin().mint(&st.other, &(5 * ONE));
    st.usdc().transfer(&st.other, &st.contract_id, &(5 * ONE));
    let s = st.usdc_stats();
    // token_balance rose, total_deposited did NOT → unattributed remainder.
    assert_eq!(s.token_balance, USDC_DEPOSIT + 5 * ONE);
    assert_eq!(s.total_deposited, USDC_DEPOSIT);
    assert_eq!(s.total_paid, 0);
    assert_eq!(
        s.token_balance - (s.total_deposited - s.total_paid),
        5 * ONE,
        "unattributed = balance - (deposited - paid)"
    );
}

// ---------------------------------------------------------------------------
// Disbursement creation (asset-specific reservations)
// ---------------------------------------------------------------------------

#[test]
fn create_usdc_request_reserves_only_usdc() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);
    st.env.ledger().with_mut(|l| l.timestamp = 1_700_000_000);

    let id = st.create_usdc_default();
    assert_eq!(id, 1);
    let d = st.client().get_disbursement(&id);
    assert_eq!(d.id, 1);
    assert_eq!(d.asset, st.usdc_id);
    assert_eq!(d.creator, st.admin);
    assert_eq!(d.recipient, st.recipient);
    assert_eq!(d.amount, USDC_REQUEST);
    assert_eq!(d.category, Category::Water);
    assert_eq!(d.purpose, text(&st.env, "Borehole Pump Repair"));
    assert_eq!(d.resolution_ref, text(&st.env, "MBCF-RES-001"));
    assert_eq!(d.approvals, 0);
    assert_eq!(d.status, DisbursementStatus::Pending);
    assert_eq!(d.created_at, 1_700_000_000);
    assert_eq!(d.executed_at, 0);

    let usdc = st.usdc_stats();
    assert_eq!(usdc.reserved, USDC_REQUEST);
    assert_eq!(usdc.available, USDC_DEPOSIT - USDC_REQUEST);
    assert_eq!(usdc.pending_count, 1);
    // EURC completely untouched.
    let eurc = st.eurc_stats();
    assert_eq!(eurc.reserved, 0);
    assert_eq!(eurc.available, EURC_DEPOSIT);
    assert_eq!(eurc.pending_count, 0);
}

#[test]
fn create_eurc_request_reserves_only_eurc() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);

    let id = st.create_eurc_default();
    let d = st.client().get_disbursement(&id);
    assert_eq!(d.asset, st.eurc_id);
    assert_eq!(d.amount, EURC_REQUEST);
    assert_eq!(d.category, Category::Enterprise);

    let eurc = st.eurc_stats();
    assert_eq!(eurc.reserved, EURC_REQUEST);
    assert_eq!(eurc.available, EURC_DEPOSIT - EURC_REQUEST);
    // USDC untouched by an EURC request.
    let usdc = st.usdc_stats();
    assert_eq!(usdc.reserved, 0);
    assert_eq!(usdc.available, USDC_DEPOSIT);
}

#[test]
fn create_rejects_unapproved_asset_and_non_admin() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    let rogue_id = register_sac(&st.env);

    let res = st.client().try_create_disbursement(
        &st.admin,
        &rogue_id,
        &st.recipient,
        &ONE,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::AssetNotApproved)));

    let res = st.client().try_create_disbursement(
        &st.other,
        &st.usdc_id,
        &st.recipient,
        &USDC_REQUEST,
        &Category::Water,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::Unauthorized)));
    assert_eq!(st.usdc_stats().reserved, 0);
}

#[test]
fn create_rejects_invalid_inputs() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);

    // zero amount
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &0,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidAmount)));

    // recipient == contract
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.contract_id,
        &ONE,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidRecipient)));

    // empty purpose
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &ONE,
        &Category::Other,
        &text(&st.env, ""),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidInput)));

    // over-length purpose (201 chars)
    let long = "x".repeat(201);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &ONE,
        &Category::Other,
        &String::from_str(&st.env, &long),
        &text(&st.env, "REF"),
    );
    assert_eq!(res, Err(Ok(Error::InvalidInput)));

    // over-length resolution reference (65 chars)
    let long_ref = "R".repeat(65);
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &ONE,
        &Category::Other,
        &text(&st.env, "Purpose"),
        &String::from_str(&st.env, &long_ref),
    );
    assert_eq!(res, Err(Ok(Error::InvalidInput)));
}

#[test]
fn cross_asset_funds_cannot_cover_each_other() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT); // 600 USDC
    st.fund_eurc(EURC_DEPOSIT); // 400 EURC

    // 601 USDC is over the USDC balance even though 400 EURC sits in the fund.
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &(USDC_DEPOSIT + ONE),
        &Category::Water,
        &text(&st.env, "A"),
        &text(&st.env, "R-A"),
    );
    assert_eq!(res, Err(Ok(Error::InsufficientAvailable)));

    // 401 EURC is over the EURC balance even though 600 USDC sits in the fund.
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.eurc_id,
        &st.recipient,
        &(EURC_DEPOSIT + ONE),
        &Category::Enterprise,
        &text(&st.env, "B"),
        &text(&st.env, "R-B"),
    );
    assert_eq!(res, Err(Ok(Error::InsufficientAvailable)));
}

#[test]
fn usdc_overcommit_is_blocked_while_eurc_stays_available() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);

    // Reserve 400 USDC (leave 200 available).
    let a = st.client().create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &(400 * ONE),
        &Category::Water,
        &text(&st.env, "A"),
        &text(&st.env, "R-A"),
    );
    // 201 more USDC would exceed the remaining 200 — rejected.
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &(201 * ONE),
        &Category::Water,
        &text(&st.env, "B"),
        &text(&st.env, "R-B"),
    );
    assert_eq!(res, Err(Ok(Error::InsufficientAvailable)));

    // Exactly the remaining 200 USDC is fine.
    let _b = st.client().create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &(200 * ONE),
        &Category::Water,
        &text(&st.env, "B"),
        &text(&st.env, "R-B"),
    );
    assert_eq!(st.usdc_stats().available, 0);

    // EURC is untouched: the full 400 EURC remains available for EURC requests.
    assert_eq!(st.eurc_stats().available, EURC_DEPOSIT);
    let _c = st.create_eurc_default();
    assert_eq!(st.eurc_stats().available, EURC_DEPOSIT - EURC_REQUEST);

    // Cancel USDC request A → releases 400 USDC; EURC reservation unchanged.
    st.client().cancel_disbursement(&st.admin, &a);
    assert_eq!(st.usdc_stats().reserved, 200 * ONE);
    assert_eq!(st.usdc_stats().available, 400 * ONE);
    assert_eq!(st.eurc_stats().reserved, EURC_REQUEST);
}

#[test]
fn duplicate_guard_is_scoped_per_asset() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);
    let a = st.create_usdc_default();
    // Identical tuple in the SAME asset while pending → rejected.
    let res = st.client().try_create_disbursement(
        &st.admin,
        &st.usdc_id,
        &st.recipient,
        &USDC_REQUEST,
        &Category::Water,
        &text(&st.env, "Borehole Pump Repair"),
        &text(&st.env, "MBCF-RES-001"),
    );
    assert_eq!(res, Err(Ok(Error::DuplicateRequest)));
    // Same tuple in the OTHER asset is a different request (dedupe is asset-scoped).
    let b = st.client().create_disbursement(
        &st.admin,
        &st.eurc_id,
        &st.recipient,
        &USDC_REQUEST,
        &Category::Water,
        &text(&st.env, "Borehole Pump Repair"),
        &text(&st.env, "MBCF-RES-001"),
    );
    assert_eq!(b, a + 1);
    // After cancelling the USDC one, the same USDC request can be re-issued.
    st.client().cancel_disbursement(&st.admin, &a);
    let a2 = st.create_usdc_default();
    assert_eq!(a2, b + 1);
}

// ---------------------------------------------------------------------------
// Approvals — the same shared signatory rules apply to every asset
// ---------------------------------------------------------------------------

#[test]
fn shared_approval_workflow_applies_to_usdc_and_eurc() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);
    let usdc_req = st.create_usdc_default();
    let eurc_req = st.create_eurc_default();

    // USDC request: one approval, then threshold with the second signer.
    assert_eq!(st.client().approve_disbursement(&st.s1, &usdc_req), 1);
    assert!(st.client().has_approved(&usdc_req, &st.s1));
    assert!(!st.client().has_approved(&usdc_req, &st.s2));
    let approvers = st.client().get_approvals(&usdc_req);
    assert_eq!(approvers.len(), 1);
    assert_eq!(approvers.get(0).unwrap(), st.s1);
    assert_eq!(st.client().approve_disbursement(&st.s2, &usdc_req), 2);

    // EURC request: identical rules, independent approval state.
    assert_eq!(st.client().approve_disbursement(&st.s3, &eurc_req), 1);
    assert_eq!(st.client().approve_disbursement(&st.s1, &eurc_req), 2);
    let eurc_approvers = st.client().get_approvals(&eurc_req);
    assert_eq!(eurc_approvers.len(), 2);
    assert_eq!(eurc_approvers.get(0).unwrap(), st.s1); // registry order
    assert_eq!(eurc_approvers.get(1).unwrap(), st.s3);
}

#[test]
fn approve_rejects_non_signatory_duplicate_and_unknown() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);
    let usdc_req = st.create_usdc_default();
    let eurc_req = st.create_eurc_default();

    // Non-signatory rejected for both assets.
    let res = st.client().try_approve_disbursement(&st.other, &usdc_req);
    assert_eq!(res, Err(Ok(Error::Unauthorized)));
    let res = st.client().try_approve_disbursement(&st.other, &eurc_req);
    assert_eq!(res, Err(Ok(Error::Unauthorized)));

    // Duplicate approval rejected (cannot be counted twice).
    st.client().approve_disbursement(&st.s1, &usdc_req);
    let res = st.client().try_approve_disbursement(&st.s1, &usdc_req);
    assert_eq!(res, Err(Ok(Error::AlreadyApproved)));
    assert_eq!(st.client().get_disbursement(&usdc_req).approvals, 1);

    // Unknown request id.
    let res = st.client().try_approve_disbursement(&st.s1, &99);
    assert_eq!(res, Err(Ok(Error::RequestNotFound)));
}

#[test]
fn approvals_do_not_leak_between_requests_or_assets() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);
    let usdc_req = st.create_usdc_default();
    let eurc_req = st.create_eurc_default();

    // s1 approves the USDC request only.
    st.client().approve_disbursement(&st.s1, &usdc_req);
    // The EURC request still shows zero approvals and s1 did not approve it.
    assert_eq!(st.client().get_disbursement(&eurc_req).approvals, 0);
    assert!(!st.client().has_approved(&eurc_req, &st.s1));
    // The same signer may approve the EURC request separately.
    assert_eq!(st.client().approve_disbursement(&st.s1, &eurc_req), 1);
}

#[test]
fn approve_rejects_paid_and_cancelled_requests() {
    let st = setup();
    st.fund_usdc(USDC_DEPOSIT);
    st.fund_eurc(EURC_DEPOSIT);
    let usdc_req = st.create_usdc_default();
    st.client().approve_disbursement(&st.s1, &usdc_req);
    st.client().approve_disbursement(&st.s2, &usdc_req);
    st.client().execute_disbursement(&usdc_req);
    let res = st.client().try_approve_disbursement(&st.s3, &usdc_req);
    assert_eq!(res, Err(Ok(Error::NotPending)));

    let eurc_req = st.create_eurc_default();
    st.client().cancel_disbursement(&st.admin, &eurc_req);
    let res = st.client().try_approve_disbursement(&st.s1, &eurc_req);
    assert_eq!(res, Err(Ok(Error::NotPending)));
}

#[test]
fn approve_beyond_threshold_is_allowed() {
    let st = setup();
    st.fund_eurc(EURC_DEPOSIT);
    let id = st.create_eurc_default();
    st.client().approve_disbursement(&st.s1, &id);
    st.client().approve_disbursement(&st.s2, &id);
    assert_eq!(st.client().approve_disbursement(&st.s3, &id), 3);
}
