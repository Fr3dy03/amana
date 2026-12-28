#![cfg(feature = "wasm-tests")]
//! Integration tests that exercise the **compiled Wasm artifact** (not the
//! native Rust contract). Requires `stellar contract build` first, which
//! writes `target/wasm32v1-none/release/amana_fund.wasm`.
//!
//! Run with: `cargo test --features wasm-tests`

use amana_fund::{AmanaFundClient, Category, DisbursementStatus, Error};
use soroban_sdk::testutils::{Address as _, Ledger as _};
use soroban_sdk::{token, vec, Address, Env, String};

const ONE_USDC: i128 = 10_000_000;
const FUND_AMOUNT: i128 = 1_000 * ONE_USDC;
const REQUEST_AMOUNT: i128 = 250 * ONE_USDC;

const WASM: &[u8] = include_bytes!("../target/wasm32v1-none/release/amana_fund.wasm");

fn text(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

/// Full demo lifecycle against the actual compiled Wasm:
/// init -> deposit 1000 -> create 250 -> 1 approval -> execute fails ->
/// 2nd approval -> execute pays 250 -> 750 remains -> replay fails.
#[test]
fn wasm_artifact_full_lifecycle() {
    let env = Env::default();
    env.mock_all_auths();

    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let token_admin = token::StellarAssetClient::new(&env, &token_id);
    let token = token::TokenClient::new(&env, &token_id);

    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);
    let s3 = Address::generate(&env);
    let recipient = Address::generate(&env);

    // Deploy the compiled Wasm under test.
    let contract_id = env.register(WASM, ());
    let client = AmanaFundClient::new(&env, &contract_id);

    client.initialize(
        &admin,
        &token_id,
        &text(&env, "MBCF-WASM-001"),
        &vec![&env, s1.clone(), s2.clone(), s3.clone()],
        &2u32,
    );

    // Deposit 1,000 USDC.
    token_admin.mint(&admin, &FUND_AMOUNT);
    let total = client.deposit(&admin, &FUND_AMOUNT);
    assert_eq!(total, FUND_AMOUNT);
    assert_eq!(token.balance(&contract_id), FUND_AMOUNT);

    // Create the 250 USDC request.
    env.ledger().with_mut(|l| l.timestamp = 1_800_000_000);
    let id = client.create_disbursement(
        &admin,
        &recipient,
        &REQUEST_AMOUNT,
        &Category::Water,
        &text(&env, "Borehole Pump Repair"),
        &text(&env, "MBCF-RES-001"),
    );
    assert_eq!(id, 1);

    // First approval: execution must be refused by the Wasm contract.
    client.approve_disbursement(&s1, &id);
    let res = client.try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::ThresholdNotMet)));
    assert_eq!(token.balance(&recipient), 0);

    // Second approval reaches the threshold.
    client.approve_disbursement(&s2, &id);

    // Execute: the contract transfers 250 USDC from its own balance.
    env.ledger().with_mut(|l| l.timestamp = 1_800_000_500);
    let paid = client.execute_disbursement(&id);
    assert_eq!(paid.status, DisbursementStatus::Paid);
    assert_eq!(paid.executed_at, 1_800_000_500);
    assert_eq!(token.balance(&recipient), REQUEST_AMOUNT);
    assert_eq!(token.balance(&contract_id), 750 * ONE_USDC);

    let stats = client.get_stats();
    assert_eq!(stats.reserved, 0);
    assert_eq!(stats.total_paid, REQUEST_AMOUNT);
    assert_eq!(stats.available, 750 * ONE_USDC);
    assert_eq!(stats.paid_count, 1);

    // Replay is rejected by the Wasm contract.
    let res = client.try_execute_disbursement(&id);
    assert_eq!(res, Err(Ok(Error::NotPending)));
    assert_eq!(token.balance(&recipient), REQUEST_AMOUNT);
}

/// Wasm-level negative check: a non-signatory cannot approve.
#[test]
fn wasm_artifact_rejects_non_signatory_approval() {
    let env = Env::default();
    env.mock_all_auths();

    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let admin = Address::generate(&env);
    let s1 = Address::generate(&env);
    let s2 = Address::generate(&env);
    let outsider = Address::generate(&env);
    let recipient = Address::generate(&env);

    let contract_id = env.register(WASM, ());
    let client = AmanaFundClient::new(&env, &contract_id);
    client.initialize(
        &admin,
        &token_id,
        &text(&env, "MBCF-WASM-002"),
        &vec![&env, s1.clone(), s2.clone()],
        &2u32,
    );

    token::StellarAssetClient::new(&env, &token_id).mint(&admin, &FUND_AMOUNT);
    client.deposit(&admin, &FUND_AMOUNT);
    let id = client.create_disbursement(
        &admin,
        &recipient,
        &REQUEST_AMOUNT,
        &Category::Other,
        &text(&env, "Purpose"),
        &text(&env, "REF"),
    );

    let res = client.try_approve_disbursement(&outsider, &id);
    assert_eq!(res, Err(Ok(Error::Unauthorized)));
    assert_eq!(client.get_disbursement(&id).approvals, 0);
}
