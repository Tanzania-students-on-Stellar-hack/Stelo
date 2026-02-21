import * as StellarSdk from "@stellar/stellar-sdk";

const server = new StellarSdk.Horizon.Server(
  "https://horizon-testnet.stellar.org"
);

// --------------- Testnet stablecoin (USDTEST) issuer ------------------------
// Lazy getters so Keypair.fromSecret is never called at module-evaluation time
// (avoids SSR / Next.js module-init crashes).
const USDTEST_ISSUER_SECRET =
  process.env.NEXT_PUBLIC_USDTEST_ISSUER_SECRET ??
  "SC673ZRPLKAHQUDW3J7YKU2JLTMMJMQXZXYHNCXYXWYRQD2TMR2T3RX5"; // testnet only

let _issuerKeypair: StellarSdk.Keypair | null = null;
let _usdtestAsset: StellarSdk.Asset | null = null;

function getIssuerKeypair(): StellarSdk.Keypair {
  if (!_issuerKeypair) _issuerKeypair = StellarSdk.Keypair.fromSecret(USDTEST_ISSUER_SECRET);
  return _issuerKeypair;
}

function getUSDTESTAsset(): StellarSdk.Asset {
  if (!_usdtestAsset) _usdtestAsset = new StellarSdk.Asset("USDTEST", getIssuerKeypair().publicKey());
  return _usdtestAsset;
}


interface AccountData {
  id: string;
  balances: { asset_type: string; asset_code?: string; asset_issuer?: string; balance: string }[];
}

export interface PaymentRecord {
  id: string;
  hash: string;
  createdAt: string;
  type: "sent" | "received" | "create_account";
  amount: string;
  amountTsh: string;
  counterparty: string;
  explorerUrl: string;
  successful: boolean;
}

class StellarHelper {
  private keypair: StellarSdk.Keypair | null = null;
  private accountData: AccountData | null = null;

  // --------------- wallet persistence (localStorage mnemonic) ---------------

  getMnemonic(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("mnemonic");
  }

  setMnemonic(mnemonic: string) {
    localStorage.setItem("mnemonic", mnemonic);
  }

  clearMnemonic() {
    localStorage.removeItem("mnemonic");
  }

  // --------------- keypair from secret stored as "mnemonic" -----------------
  // The Flutter app used a 24-word mnemonic → Wallet → KeyPair.
  // The JS Stellar SDK doesn't ship a built-in BIP-39 wallet, so we store the
  // secret key directly (generated via Keypair.random()).  This keeps the same
  // localStorage-based persistence flow.

  async getOrRestoreKeypair(): Promise<StellarSdk.Keypair | null> {
    const secret = this.getMnemonic();
    if (!secret) return null;
    try {
      this.keypair = StellarSdk.Keypair.fromSecret(secret);
      return this.keypair;
    } catch {
      return null;
    }
  }

  async createWallet(): Promise<StellarSdk.Keypair> {
    const kp = StellarSdk.Keypair.random();
    this.keypair = kp;
    this.setMnemonic(kp.secret());
    return kp;
  }

  getKeypair(): StellarSdk.Keypair | null {
    return this.keypair;
  }

  getPublicKey(): string | null {
    return this.keypair?.publicKey() ?? null;
  }

  // --------------- friendbot funding (testnet only) -------------------------

  async fundAccount(): Promise<boolean> {
    if (!this.keypair) throw new Error("Generate keypair first");
    const url = `https://friendbot.stellar.org?addr=${encodeURIComponent(
      this.keypair.publicKey()
    )}`;
    const res = await fetch(url);
    return res.ok;
  }

  // --------------- account data ---------------------------------------------

  async getAccountData(): Promise<AccountData> {
    if (!this.keypair) throw new Error("Generate keypair first");
    const account = await server.loadAccount(this.keypair.publicKey());
    this.accountData = {
      id: account.accountId(),
      balances: account.balances.map((b) => ({
        asset_type: b.asset_type,
        asset_code: (b as unknown as Record<string, unknown>).asset_code as string | undefined,
        asset_issuer: (b as unknown as Record<string, unknown>).asset_issuer as string | undefined,
        balance: b.balance,
      })),
    };
    console.log("[getAccountData] balances:", JSON.stringify(this.accountData.balances));
    return this.accountData;
  }

  getAccountId(): string | null {
    return this.accountData?.id ?? this.keypair?.publicKey() ?? null;
  }

  // --------------- balance --------------------------------------------------

  async getAccountBalance(): Promise<string> {
    if (!this.accountData) throw new Error("Get account data first");
    for (const b of this.accountData.balances) {
      if (b.asset_type === "native") {
        const xlm = parseFloat(b.balance);
        const tsh = xlm * 2580; // XLM → TSh (Tanzanian Shilling)
        return tsh.toFixed(2);
      }
    }
    return "0";
  }

  getXLMBalance(): string {
    if (!this.accountData) return "0";
    const b = this.accountData.balances.find((b) => b.asset_type === "native");
    return b ? parseFloat(b.balance).toFixed(4) : "0";
  }

  // --------------- transactions ---------------------------------------------

  async getAccountTransactions(): Promise<
    StellarSdk.Horizon.ServerApi.TransactionRecord[]
  > {
    if (!this.accountData) throw new Error("Get account data first");
    const page = await server
      .transactions()
      .forAccount(this.accountData.id)
      .order("desc")
      .limit(20)
      .call();
    return page.records ?? [];
  }

  // --------------- payments -------------------------------------------------

  async getAccountPayments(): Promise<
    StellarSdk.Horizon.ServerApi.OperationRecord[]
  > {
    if (!this.accountData) throw new Error("Get account data first");
    const page = await server
      .payments()
      .forAccount(this.accountData.id)
      .order("desc")
      .limit(20)
      .call();
    return page.records ?? [];
  }

  async getPaymentHistory(): Promise<PaymentRecord[]> {
    if (!this.accountData) throw new Error("Get account data first");
    const myId = this.accountData.id;
    const page = await server
      .payments()
      .forAccount(myId)
      .order("desc")
      .limit(30)
      .call();

    const records: PaymentRecord[] = [];
    for (const op of page.records as unknown as Record<string, unknown>[]) {
      const opType = op.type as string;
      let amount = "0";
      let counterparty = "";
      let type: PaymentRecord["type"] = "sent";

      if (opType === "payment") {
        amount = op.amount as string;
        const from = op.from as string;
        const to = op.to as string;
        if (from === myId) {
          type = "sent";
          counterparty = to;
        } else {
          type = "received";
          counterparty = from;
        }
      } else if (opType === "create_account") {
        amount = (op.starting_balance as string) ?? "0";
        const funder = op.funder as string;
        const account = op.account as string;
        type = "create_account";
        counterparty = funder === myId ? account : funder;
      } else {
        continue;
      }

      const hash = (op.transaction_hash as string) ?? "";
      const xlm = parseFloat(amount);
      records.push({
        id: op.id as string,
        hash,
        createdAt: op.created_at as string,
        type,
        amount: xlm.toFixed(4),
        amountTsh: (xlm * 2580).toFixed(2),
        counterparty,
        explorerUrl: `https://stellar.expert/explorer/testnet/tx/${hash}`,
        successful: true,
      });
    }
    return records;
  }

  // --------------- savings (claimable balance) --------------------------------

  async createSavingsLock(
    amount: string,
    unlockAfterSeconds: number
  ): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair || !this.accountData)
      throw new Error("Get account data first");

    const sender = await server.loadAccount(this.keypair.publicKey());
    const unlockTime = Math.floor(Date.now() / 1000) + unlockAfterSeconds;

    const claimant = new StellarSdk.Claimant(
      this.keypair.publicKey(),
      StellarSdk.Claimant.predicateNot(
        StellarSdk.Claimant.predicateBeforeAbsoluteTime(String(unlockTime))
      )
    );

    const tx = new StellarSdk.TransactionBuilder(sender, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: StellarSdk.Networks.TESTNET,
    })
      .addOperation(
        StellarSdk.Operation.createClaimableBalance({
          asset: getUSDTESTAsset(),
          amount,
          claimants: [claimant],
        })
      )
      .setTimeout(30)
      .build();

    tx.sign(this.keypair);
    return await server.submitTransaction(tx);
  }

  async claimSavings(
    balanceId: string
  ): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair || !this.accountData)
      throw new Error("Get account data first");

    const sender = await server.loadAccount(this.keypair.publicKey());

    const tx = new StellarSdk.TransactionBuilder(sender, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: StellarSdk.Networks.TESTNET,
    })
      .addOperation(
        StellarSdk.Operation.claimClaimableBalance({ balanceId })
      )
      .setTimeout(30)
      .build();

    tx.sign(this.keypair);
    return await server.submitTransaction(tx);
  }

  async getSavingsBalances(): Promise<
    { id: string; amount: string; amountTsh: string; claimableAt: string }[]
  > {
    if (!this.keypair) throw new Error("Generate keypair first");
    const res = await server
      .claimableBalances()
      .claimant(this.keypair.publicKey())
      .order("desc")
      .limit(20)
      .call();

    return res.records.map((r) => {
      const usdtest = parseFloat(r.amount);
      // Try to extract the unlock time from the predicate
      let claimableAt = "Now";
      try {
        const pred = r.claimants[0]?.predicate;
        const inner = (pred as Record<string, unknown>)?.not as Record<string, unknown> | undefined;
        const abs = inner?.abs_before as string | undefined;
        if (abs) claimableAt = abs;
      } catch { /* ignore */ }

      return {
        id: r.id,
        amount: usdtest.toFixed(2),
        amountTsh: (usdtest * 2580).toFixed(2),
        claimableAt,
      };
    });
  }

  // --------------- send payment ---------------------------------------------

  async sendPayment(
    amount: string,
    destinationId: string
  ): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair || !this.accountData)
      throw new Error("Get account data first");

    const sender = await server.loadAccount(this.keypair.publicKey());

    const tx = new StellarSdk.TransactionBuilder(sender, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: StellarSdk.Networks.TESTNET,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination: destinationId,
          asset: StellarSdk.Asset.native(),
          amount,
        })
      )
      .setTimeout(30)
      .build();

    tx.sign(this.keypair);
    const response = await server.submitTransaction(tx);
    return response;
  }

  // --------------- create token (non-native asset) --------------------------

  async createToken(
    tokenName: string,
    _tokenAmount: number
  ): Promise<StellarSdk.Asset> {
    if (!this.keypair) throw new Error("Generate keypair first");
    const asset = new StellarSdk.Asset(tokenName, this.keypair.publicKey());
    return asset;
  }

  // --------------- helpers --------------------------------------------------

  private extractTxError(err: unknown): string {
    try {
      const e = err as Record<string, unknown>;
      const data = (e.response as Record<string, unknown>)?.data as Record<string, unknown> | undefined;
      const extras = data?.extras as Record<string, unknown> | undefined;
      const codes = extras?.result_codes as Record<string, unknown> | undefined;
      if (codes?.operations) return `Stellar error: ${JSON.stringify(codes)}`;
      if (codes?.transaction) return `Stellar tx error: ${codes.transaction}`;
      if (data?.detail) return String(data.detail);
    } catch { /* ignore */ }
    if (err instanceof Error) return err.message;
    return String(err);
  }

  // --------------- testnet stablecoin (USDTEST) ------------------------------

  /** Fund the issuer account via Friendbot (run once on testnet setup). */
  async setupIssuer(): Promise<void> {
    try {
      await server.loadAccount(getIssuerKeypair().publicKey());
    } catch {
      // Account doesn't exist yet — fund it
      const res = await fetch(
        `https://friendbot.stellar.org?addr=${encodeURIComponent(getIssuerKeypair().publicKey())}`
      );
      if (!res.ok) throw new Error("Failed to fund USDTEST issuer via Friendbot");
    }
  }

  /** Create a trustline so the user's account can hold USDTEST. */
  async addTrustline(asset: StellarSdk.Asset = getUSDTESTAsset()): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair) throw new Error("Generate keypair first");
    const account = await server.loadAccount(this.keypair.publicKey());
    const tx = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: StellarSdk.Networks.TESTNET,
    })
      .addOperation(
        StellarSdk.Operation.changeTrust({ asset, limit: "1000000000" })
      )
      .setTimeout(30)
      .build();
    tx.sign(this.keypair);
    return server.submitTransaction(tx);
  }

  /** Issuer mints USDTEST directly to the user's account (simulates on-ramp). */
  async mintUSDTEST(amount: string): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair) throw new Error("Generate keypair first");
    console.log("[mintUSDTEST] amount:", amount, "to:", this.keypair.publicKey());
    console.log("[mintUSDTEST] issuer:", getIssuerKeypair().publicKey());
    try {
      const issuerAccount = await server.loadAccount(getIssuerKeypair().publicKey());
      const tx = new StellarSdk.TransactionBuilder(issuerAccount, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: StellarSdk.Networks.TESTNET,
      })
        .addOperation(
          StellarSdk.Operation.payment({
            destination: this.keypair.publicKey(),
            asset: getUSDTESTAsset(),
            amount,
          })
        )
        .setTimeout(30)
        .build();
      tx.sign(getIssuerKeypair());
      const res = await server.submitTransaction(tx);
      console.log("[mintUSDTEST] success, hash:", res.hash);
      return res;
    } catch (err) {
      const msg = this.extractTxError(err);
      console.error("[mintUSDTEST] FAILED:", msg, err);
      throw new Error(msg);
    }
  }

  /** Send USDTEST from the user's account to a destination. */
  async sendUSDTEST(
    amount: string,
    destinationId: string
  ): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair) throw new Error("Generate keypair first");
    console.log("[sendUSDTEST] amount:", amount, "to:", destinationId);
    try {
      const account = await server.loadAccount(this.keypair.publicKey());
      const tx = new StellarSdk.TransactionBuilder(account, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: StellarSdk.Networks.TESTNET,
      })
        .addOperation(
          StellarSdk.Operation.payment({
            destination: destinationId,
            asset: getUSDTESTAsset(),
            amount,
          })
        )
        .setTimeout(30)
        .build();
      tx.sign(this.keypair);
      const res = await server.submitTransaction(tx);
      console.log("[sendUSDTEST] success, hash:", res.hash);
      return res;
    } catch (err) {
      const msg = this.extractTxError(err);
      console.error("[sendUSDTEST] FAILED:", msg, err);
      throw new Error(msg);
    }
  }

  /** Burn USDTEST by sending it back to the issuer (removes from circulation). */
  async burnUSDTEST(
    amount: string
  ): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    if (!this.keypair) throw new Error("Generate keypair first");
    const issuerAddress = getIssuerKeypair().publicKey();
    console.log("[burnUSDTEST] burning amount:", amount, "to issuer:", issuerAddress);
    try {
      const account = await server.loadAccount(this.keypair.publicKey());
      const tx = new StellarSdk.TransactionBuilder(account, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: StellarSdk.Networks.TESTNET,
      })
        .addOperation(
          StellarSdk.Operation.payment({
            destination: issuerAddress,
            asset: getUSDTESTAsset(),
            amount,
          })
        )
        .setTimeout(30)
        .build();
      tx.sign(this.keypair);
      const res = await server.submitTransaction(tx);
      console.log("[burnUSDTEST] success, hash:", res.hash);
      return res;
    } catch (err) {
      const msg = this.extractTxError(err);
      console.error("[burnUSDTEST] FAILED:", msg, err);
      throw new Error(msg);
    }
  }

  /** Returns USDTEST balance as a string, or "0" if no trustline. */
  getUSDTESTBalance(): string {
    if (!this.accountData) return "0";
    const issuerPub = getIssuerKeypair().publicKey();
    const b = this.accountData.balances.find(
      (b) => b.asset_code === "USDTEST" && b.asset_issuer === issuerPub
    );
    console.log("[getUSDTESTBalance] looking for issuer:", issuerPub, "found:", b ? b.balance : "none");
    return b ? parseFloat(b.balance).toFixed(2) : "0";
  }

  /** Returns true if the user already has a USDTEST trustline. */
  hasUSDTESTTrustline(): boolean {
    if (!this.accountData) return false;
    return this.accountData.balances.some(
      (b) => b.asset_code === "USDTEST" && b.asset_issuer === getIssuerKeypair().publicKey()
    );
  }

  /** Returns all non-native balances (custom assets). */
  getCustomBalances(): { code: string; issuer: string; balance: string }[] {
    if (!this.accountData) return [];
    return this.accountData.balances
      .filter((b) => b.asset_type !== "native" && b.asset_type !== "liquidity_pool_shares")
      .map((b) => ({
        code: b.asset_code ?? "",
        issuer: b.asset_issuer ?? "",
        balance: parseFloat(b.balance).toFixed(2),
      }));
  }

  // --------------- logout ---------------------------------------------------

  logout() {
    this.clearMnemonic();
    this.keypair = null;
    this.accountData = null;
  }
}

// Singleton
export const stellarHelper = new StellarHelper();
