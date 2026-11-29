import bs58 from "bs58";
import { config } from "./env";

/**
 * Read receipts from the deployed program WITHOUT @solana/web3.js.
 *
 * The project runs its server runtime in a Cloudflare Worker (workerd). The
 * Solana SDK pulls in rpc-websockets, which cannot be bundled there, so we use
 * plain JSON-RPC over fetch and decode the Anchor account with a DataView.
 * The write path (signing `record_receipt`) lives in the Node-only
 * `services/anchor-service/`.
 */
export const programId = config.receiptProgramId;

export type OnChainReceipt = {
  owner: string;
  providerRef: string;
  biller: string;
  recipient: string;
  amountUsdc: number;
  fiatAmount: number;
  country: string;
  timestamp: number;
  address: string;
};

function readString(view: DataView, offset: number): [string, number] {
  const len = view.getUint32(offset, true);
  const bytes = new Uint8Array(view.buffer, view.byteOffset + offset + 4, len);
  return [new TextDecoder().decode(bytes), offset + 4 + len];
}

function decodeReceipt(data: Uint8Array): Omit<OnChainReceipt, "address"> | null {
  try {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let o = 8; // Anchor account discriminator
    const owner = bs58.encode(new Uint8Array(data.slice(o, o + 32))); o += 32;
    o += 32; // authority
    let field: [string, number];
    field = readString(view, o); const providerRef = field[0]; o = field[1];
    field = readString(view, o); const biller = field[0]; o = field[1];
    field = readString(view, o); const recipient = field[0]; o = field[1];
    const amountUsdc = Number(view.getBigUint64(o, true)) / 1_000_000; o += 8;
    const fiatAmount = Number(view.getBigUint64(o, true)) / 100; o += 8;
    field = readString(view, o); const country = field[0]; o = field[1];
    const timestamp = Number(view.getBigInt64(o, true)) * 1000;
    return { owner, providerRef, biller, recipient, amountUsdc, fiatAmount, country, timestamp };
  } catch {
    return null;
  }
}

/** Returns [] only when no program is configured; the UI then shows an empty state. */
export async function fetchReceipts(owner?: string): Promise<OnChainReceipt[]> {
  if (!programId || !owner) return [];
  try {
    const response = await fetch(config.solanaRpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getProgramAccounts",
        params: [
          programId,
          {
            encoding: "base64",
            filters: [
              { memcmp: { offset: 8, bytes: owner } },
            ],
          },
        ],
      }),
    });
    const json = await response.json();
    return (json.result ?? [])
      .map((row: any) => {
        const decoded = decodeReceipt(bs58.decode(row.account.data[0]));
        return decoded ? { ...decoded, address: row.pubkey } : null;
      })
      .filter(Boolean) as OnChainReceipt[];
  } catch {
    return [];
  }
}
