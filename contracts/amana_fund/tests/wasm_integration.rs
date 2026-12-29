#![cfg(feature = "wasm-tests")]
//! Integration tests that exercise the **compiled Wasm artifact** (not the
//! native Rust contract). Requires `stellar contract build` first, which
//! writes `target/wasm32v1-none/release/amana_fund.wasm`.
//!
//! Run with: `cargo test --features wasm-tests`

use amana_fund::{AmanaFundClient, Category, DisbursementStatus, Error};
use soroban_sdk::testutils::{Address as _, Ledger as _};
use soroban_sdk::{token, vec, Address, Env, String};

const ONE: i128 = 10_000_000;
const USDC_DEPOSIT: i128 = 600 * ONE;
const EURC_DEPOSIT: i128 = 400 * ONE;
const USDC_REQUEST: i128 = 200 * ONE;
const EURC_REQUEST: i128 = 150 * ONE;

const WASM: &[u8] = include_bytes!("../target/wasm32v1-none/release/amana_fund.wasm");

fn text(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

/// Full multi-asset demo lifecycle against the actual compiled Wasm:
/// init([USDC, EURC]) -> deposit 600 USDC + 400 EURC -> USDC request 200 ->
/// 1 approval -> execute fails -> 2nd approval -> execute pays 200 USDC ->
/// EURC request 150 -> 2 approvals -> execute pays 150 EURC -> per-asset
/// balances verified -> replay fails.
#[test]
fn wasm_artifact_multi_asset_lifecycle() {
    let env = Env::default();
    env.mock_all_auths();

    let usdc_issuer = Address::generate(&env);
    let usdc_id = env
        .register_stellar_asset_contract_v2(usdc_issuer)
        .address();
    let eurc_issuer = Address::generate(&env);
    let eurc_id = env
        .register_stellar_asset_contract_v2(eurc_issuer)
        .address();

    let usdc_admin = token::StellarAssetClient::new(&env, &usdc_id);
    let eurc_admin = token::StellarAssetClient::new(&env, &eurc_id);
    let usdc = token::TokenClient::new(&env, &usdc_id);
    let eurc = token::TokenClient::new(&env, &eurc_id);

    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);
    let s3 = Address::generate(&env);
    let recipient = Address::generate(&env);

    let contract_id = env.register(WASM, ());
    let client = AmanaFundClient::new(&env, &contract_id);

    client.initialize(
        &admin,
        &vec![&env, usdc_id.clone(), eurc_id.clone()],
        &text(&env, "MBCF-WASM-002"),
        &vec![&env, s1.clone(), s2.clone(), s3.clone()],
        &2u32,
    );

    // Deposits: independent per-asset balances.
    usdc_admin.mint(&admin, &USDC_DEPOSIT);
    eurc_admin.mint(&admin, &EURC_DEPOSIT);
    assert_eq!(
        client.deposit(&usdc_id, &admin, &USDC_DEPOSIT),
        USDC_DEPOSIT
    );
    assert_eq!(
        client.deposit(&eurc_id, &admin, &EURC_DEPOSIT),
        EURC_DEPOSIT
    );
    assert_eq!(usdc.balance(&contract_id), USDC_DEPOSIT);
    assert_eq!(eurc.balance(&contract_id), EURC_DEPOSIT);

    // USDC request 200: below threshold refuses, at threshold pays.
    env.ledger().with_mut(|l| l.timestamp = 1_800_000_000);
    let usdc_req = client.create_disbursement(
        &admin,
        &usdc_id,
        &recipient,
        &USDC_REQUEST,
        &Category::Water,
        &text(&env, "Borehole Pump Repair"),
        &text(&env, "MBCF-RES-001"),
    );
    assert_eq!(usdc_req, 1);
    client.approve_disbursement(&s1, &usdc_req);
    assert_eq!(
        client.try_execute_disbursement(&usdc_req),
        Err(Ok(Error::ThresholdNotMet))
    );
    assert_eq!(usdc.balance(&recipient), 0);
    client.approve_disbursement(&s2, &usdc_req);
    let paid = client.execute_disbursement(&usdc_req);
    assert_eq!(paid.status, DisbursementStatus::Paid);
    assert_eq!(usdc.balance(&recipient), USDC_REQUEST);
    assert_eq!(usdc.balance(&contract_id), USDC_DEPOSIT - USDC_REQUEST);
    // EURC untouched by the USDC payment.
    assert_eq!(eurc.balance(&contract_id), EURC_DEPOSIT);
    // Replay fails.
    assert_eq!(
        client.try_execute_disbursement(&usdc_req),
        Err(Ok(Error::NotPending))
    );

    // EURC request 150: same shared approval workflow, pays EURC only.
    let eurc_req = client.create_disbursement(
        &admin,
        &eurc_id,
        &recipient,
        &EURC_REQUEST,
        &Category::Enterprise,
        &text(&env, "Community Equipment"),
        &text(&env, "MBCF-RES-002"),
    );
    client.approve_disbursement(&s1, &eurc_req);
    assert_eq!(
        client.try_execute_disbursement(&eurc_req),
        Err(Ok(Error::ThresholdNotMet))
    );
    client.approve_disbursement(&s2, &eurc_req);
    let paid_eurc = client.execute_disbursement(&eurc_req);
    assert_eq!(paid_eurc.status, DisbursementStatus::Paid);
    assert_eq!(eurc.balance(&recipient), EURC_REQUEST);
    assert_eq!(eurc.balance(&contract_id), EURC_DEPOSIT - EURC_REQUEST);
    // USDC balance unchanged by the EURC payment.
    assert_eq!(usdc.balance(&contract_id), USDC_DEPOSIT - USDC_REQUEST);

    // Per-asset accounting snapshots.
    let usdc_stats = client.get_asset_stats(&usdc_id);
    let eurc_stats = client.get_asset_stats(&eurc_id);
    assert_eq!(usdc_stats.token_balance, 400 * ONE);
    assert_eq!(usdc_stats.total_paid, USDC_REQUEST);
    assert_eq!(usdc_stats.reserved, 0);
    assert_eq!(usdc_stats.available, 400 * ONE);
    assert_eq!(eurc_stats.token_balance, 250 * ONE);
    assert_eq!(eurc_stats.total_paid, EURC_REQUEST);
    assert_eq!(eurc_stats.reserved, 0);
    assert_eq!(eurc_stats.available, 250 * ONE);
}

/// The compiled Wasm rejects an asset that is not on the immutable allowlist.
#[test]
fn wasm_artifact_rejects_unapproved_asset() {
    let env = Env::default();
    env.mock_all_auths();

    let usdc_id = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let eurc_id = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let rogue_id = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let rogue_admin = token::StellarAssetClient::new(&env, &rogue_id);

    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);

    let contract_id = env.register(WASM, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    client.initialize(
        &admin,
        &vec![&env, usdc_id.clone(), eurc_id.clone()],
        &text(&env, "MBCF-WASM-003"),
        &vec![&env, s1.clone(), s2.clone()],
        &2u32,
    );

    // Deposit of an unapproved token address is refused.
    rogue_admin.mint(&admin, &(100 * ONE));
    assert_eq!(
        client.try_deposit(&rogue_id, &admin, &(100 * ONE)),
        Err(Ok(Error::AssetNotApproved))
    );
    // Creating a request in an unapproved asset is refused.
    assert_eq!(
        client.try_create_disbursement(
            &admin,
            &rogue_id,
            &Address::generate(&env),
            &(10 * ONE),
            &Category::Other,
            &text(&env, "Rogue"),
            &text(&env, "MBCF-RES-999"),
        ),
        Err(Ok(Error::AssetNotApproved))
    );
    // Reading stats for an unapproved asset is refused.
    assert_eq!(
        client.try_get_asset_stats(&rogue_id),
        Err(Ok(Error::AssetNotApproved))
    );
}
