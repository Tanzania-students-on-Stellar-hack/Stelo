# Payment Flow

```mermaid
flowchart TD
    A([User opens Dashboard]) --> B[Home Page\nBalance displayed in TSh]

    B --> C{How to pick recipient?}

    C -->|Transfer button| D[Contacts Page\nLoads all users from Supabase]
    C -->|QR Scanner button| E[Scanner Page\nCamera scans recipient QR code]

    D --> F[User searches / selects a contact\ncontact.accountId passed as qrData]
    E --> G[QR decoded → recipient public key\npassed as qrData]

    F --> H[Send Money Page]
    G --> H

    H --> I[User enters TSh amount\n+ optional note / feedback chip]
    I --> J[Tap Send]

    J --> K[Convert TSh → XLM\nxlm = tsh / 650]

    K --> L[stellarHelper.sendPayment\nBuilds Stellar transaction]

    L --> M[Load sender account\nfrom Horizon Testnet]
    M --> N[Build TransactionBuilder\nOperation.payment\nasset: XLM native\ndestination: recipient public key]
    N --> O[Sign with sender secret key\nfrom localStorage]
    O --> P[Submit to Horizon Testnet\nhttps://horizon-testnet.stellar.org]

    P --> Q{Horizon response}

    Q -->|Success| R[Refresh account data\nfrom Horizon]
    R --> S[Recalculate TSh balance\nxlm * 650]
    S --> T[Update Zustand store balance]
    T --> U[Toast: Sent TSh X to recipient]
    U --> V([Navigate back to Home Page])

    Q -->|Error| W[Toast: error message]
    W --> H
```

## Key Data Points

| Step | Detail |
|---|---|
| **Recipient source** | Supabase `users.account_id` (via Contacts) or raw public key (via QR scan) |
| **Currency conversion** | TSh ÷ 650 = XLM sent on-chain |
| **Balance display** | XLM × 650 = TSh shown in UI |
| **Signing key** | Sender's secret key stored in `localStorage["mnemonic"]` |
| **Network** | Stellar Testnet (`https://horizon-testnet.stellar.org`) |
| **Asset** | Native XLM only |
