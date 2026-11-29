use anchor_lang::prelude::*;

// Replace with the public key printed by `anchor deploy` and put the same
// value in VITE_RECEIPT_PROGRAM_ID in the frontend .env
declare_id!("7grNw7gyFEhNLfMv24a7frpcv4KUeVwopoy1tgTXmvJK");

#[program]
pub mod flow_receipts {
    use super::*;

    /// Called by the backend authority after the biller API confirms payment.
    /// Pollar-managed Solana wallets can only call `sendPayment`, so they
    /// cannot invoke this instruction directly — the backend signs it.
    pub fn record_receipt(
        ctx: Context<RecordReceipt>,
        provider_ref: String,
        biller: String,
        recipient: String,
        amount_usdc: u64,
        fiat_amount: u64,
        country: String,
        timestamp: i64,
    ) -> Result<()> {
        require!(!provider_ref.is_empty(), ErrorCode::InvalidProviderRef);

        let receipt = &mut ctx.accounts.receipt;
        receipt.owner = ctx.accounts.owner.key();
        receipt.authority = ctx.accounts.authority.key();
        receipt.provider_ref = provider_ref.clone();
        receipt.biller = biller;
        receipt.recipient = recipient;
        receipt.amount_usdc = amount_usdc;
        receipt.fiat_amount = fiat_amount;
        receipt.country = country;
        receipt.timestamp = timestamp;
        receipt.bump = ctx.bumps.receipt;

        emit!(ReceiptRecorded {
            owner: receipt.owner,
            provider_ref,
            amount_usdc,
        });
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(provider_ref: String)]
pub struct RecordReceipt<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    /// CHECK: the end user's Pollar wallet address; we only store it.
    pub owner: UncheckedAccount<'info>,

    #[account(
        init,
        payer = authority,
        space = 8 + Receipt::INIT_SPACE,
        seeds = [b"receipt", owner.key().as_ref(), provider_ref.as_bytes()],
        bump
    )]
    pub receipt: Account<'info, Receipt>,

    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Receipt {
    pub owner: Pubkey,
    pub authority: Pubkey,
    #[max_len(64)]
    pub provider_ref: String,
    #[max_len(32)]
    pub biller: String,
    #[max_len(64)]
    pub recipient: String,
    pub amount_usdc: u64,
    pub fiat_amount: u64,
    #[max_len(2)]
    pub country: String,
    pub timestamp: i64,
    pub bump: u8,
}

#[event]
pub struct ReceiptRecorded {
    pub owner: Pubkey,
    pub provider_ref: String,
    pub amount_usdc: u64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Provider reference is invalid")]
    InvalidProviderRef,
}
