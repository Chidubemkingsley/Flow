import express from "express";
import cors from "cors";
import { AnchorProvider, Program } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import BN from "bn.js";
import bs58 from "bs58";
import { readFileSync } from "node:fs";

const idl = JSON.parse(readFileSync(new URL("../../src/idl/flow_receipts.json", import.meta.url), "utf8"));

const PROGRAM_ID = process.env.VITE_RECEIPT_PROGRAM_ID;
const RPC = process.env.VITE_SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
const SECRET = process.env.RECEIPT_AUTHORITY_SECRET_KEY;
const PORT = Number(process.env.PORT ?? 8787);

if (!PROGRAM_ID || !SECRET) {
  console.error("Set VITE_RECEIPT_PROGRAM_ID and RECEIPT_AUTHORITY_SECRET_KEY");
  process.exit(1);
}

const authority = Keypair.fromSecretKey(Uint8Array.from(bs58.decode(SECRET)));
const connection = new Connection(RPC, "confirmed");
const provider = new AnchorProvider(
  connection,
  {
    publicKey: authority.publicKey,
    signTransaction: async (tx) => { tx.partialSign(authority); return tx; },
    signAllTransactions: async (txs) => { txs.forEach((tx) => tx.partialSign(authority)); return txs; },
  },
  { commitment: "confirmed" },
);
const program = new Program({ ...idl, address: PROGRAM_ID }, provider);

const app = express();
app.use(cors());
app.use(express.json());

app.post("/receipt", async (req, res) => {
  const { owner, providerRef, biller, recipient, amountUsdc, fiatAmount, country } = req.body ?? {};
  if (!owner || !providerRef || !biller || !recipient || !amountUsdc || !fiatAmount || !country) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  try {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from("receipt"), new PublicKey(owner).toBuffer(), Buffer.from(providerRef)],
      new PublicKey(PROGRAM_ID),
    );
    const signature = await program.methods
      .recordReceipt(
        providerRef,
        biller,
        recipient,
        new BN(Math.round(amountUsdc * 1_000_000)),
        new BN(Math.round(fiatAmount * 100)),
        country,
        new BN(Math.floor(Date.now() / 1000)),
      )
      .accounts({
        authority: authority.publicKey,
        owner: new PublicKey(owner),
        receipt: pda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
    res.json({ pda: pda.toBase58(), signature });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Anchor failed" });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true, program: PROGRAM_ID }));

app.listen(PORT, () => console.log(`Flow anchor service listening on ${PORT}`));
