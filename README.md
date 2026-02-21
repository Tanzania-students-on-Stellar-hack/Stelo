# Stelo — Digital Payment Platform

A modern Next.js (App Router + TypeScript) application built on the Stellar blockchain, providing fast and affordable payment solutions with integrated loyalty rewards.

> **No local Stellar node required.** The application connects to the public **Stellar Testnet** via `https://horizon-testnet.stellar.org` and uses **Friendbot** (`https://friendbot.stellar.org`) to fund test accounts with free XLM.

## ⚠️ **IMPORTANT SECURITY NOTICE** ⚠️

**THE STELLAR ISSUER KEYS ARE HARDCODED IN THIS APPLICATION FOR TESTING PURPOSES ONLY.**

**DO NOT USE THIS APPLICATION IN PRODUCTION OR WITH REAL FUNDS.**

This is a demonstration application for the Stellar testnet. All cryptographic keys, including the USDTEST token issuer secret key, are embedded in the source code for development and testing convenience. In a production environment, these keys must be:
- Stored securely in environment variables
- Protected with proper key management systems
- Never committed to version control
- Rotated regularly

---

## Overview

Stelo tackles critical challenges in modern financial transactions and customer engagement by delivering solutions that enhance efficiency, security, and user experience.

### Key Features

**Fast & Affordable Payments**  
Leveraging the Stellar blockchain, Stelo enables rapid, low-cost transactions for both peer-to-peer (P2P) and peer-to-business (P2B) payments. This approach minimizes transaction delays and reduces costs, making financial services more accessible to everyone.

**Blockchain-Powered Security**  
All transactions are secured through blockchain technology, ensuring they are encrypted, transparent, and tamper-proof. This robust security framework protects against fraud and builds trust among users.

**Automated Loyalty Rewards**  
The platform streamlines loyalty program management by automating the issuance and redemption of digital reward tokens. This enhances customer engagement while reducing administrative overhead for businesses.

**Unified Payment & Rewards Platform**  
Stelo integrates payment processing and loyalty systems into a single cohesive platform, simplifying the user experience and reducing complexity for merchants managing multiple systems.

**Financial Inclusion**  
Through its mobile-accessible digital interface, Stelo empowers unbanked and underbanked communities to participate securely in the digital economy, bridging the financial inclusion gap.

**Blockchain Interoperability**  
The platform is designed to work seamlessly with various blockchain services and decentralized applications (dApps), expanding its functionality and contributing to a stronger, more connected ecosystem.

### Use Cases

**Digital Payments & Money Transfers**  
Enables quick, cost-effective transactions for daily purchases and cross-border remittances, making it ideal for individuals and businesses alike.

**Business Payment Solutions**  
Helps merchants easily adopt digital payment methods and implement loyalty programs, improving customer retention and satisfaction while streamlining operations.

**Digital Asset Management**  
Facilitates efficient handling and transfer of digital tokens on the Stellar network, giving users greater control and flexibility over their financial assets.

---

## Quick Start

### Prerequisites

- **Node.js** v18 or later
- **npm**
- A free **[Supabase](https://supabase.com)** account

### Setup

```bash
cd nextjs-app

# Install dependencies
npm install

# Copy environment template
cp .env.local.example .env.local
```

Edit `.env.local` with your Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
# Supabase recently renamed "anon key" to "publishable default key" — they are the same value.
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-publishable-default-key
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-default-key
```

### Database Setup (Supabase)

This application uses **Supabase** (PostgreSQL) for user management. Run the following SQL in your Supabase SQL editor to create the required table:

```sql
CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text        NOT NULL,
  phone         text,
  account_id    text        UNIQUE NOT NULL,
  secret_key    text,
  created_at    timestamptz DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_users_account_id ON users(account_id);
CREATE INDEX idx_users_email ON users(email);
```

**Note:** The `secret_key` column stores encrypted Stellar secret keys. In production, implement proper encryption at rest and use a secure key management service.

### Run

```bash
npm run dev
# App available at http://localhost:3000
```

### Technology Stack

| Component | Technology |
|---|---|
| Framework | Next.js 15 (App Router + Turbopack) |
| Language | TypeScript |
| Blockchain | Stellar SDK (`@stellar/stellar-sdk`) |
| Database | Supabase (PostgreSQL) |
| State Management | Zustand 5 |
| Styling | Tailwind CSS v4 |
| Animations | Framer Motion v12 |
| QR Generation | `qrcode.react` |
| QR Scanning | `html5-qrcode` |
| Notifications | Sonner |
| Icons | Lucide React |
| Date Formatting | `timeago.js` |

### Application Features

- **Login / Wallet Creation** — Generates Stellar keypair, funds via Friendbot, stores user in Supabase
- **Dashboard** — USDTEST balance display with TSh equivalent, service shortcuts, real-time transaction history
- **Contacts** — Lists all registered users, search functionality, avatar display, recent contacts
- **Send Money** — USDTEST transfers with amount input, note field, recipient details from QR scan
- **Pay Bills** — Merchant payment system with preset utilities (electricity, water, internet, school fees)
- **Savings** — Lock USDTEST funds with time-based claimable balances for savings goals
- **Rewards** — Earn through staking (3-18% APY for 1 month to 1 year lock periods) and referral program ($5 per successful referral)
- **On-Ramp** — Deposit TSh and receive USDTEST tokens (simulated for testnet)
- **Off-Ramp** — Withdraw USDTEST and receive TSh, tokens are burned to simulate fiat payout (testnet)
- **My QR Code** — Displays account details as QR code with email and address, share functionality
- **QR Scanner** — Camera-based QR scanner that extracts recipient details for seamless payments
- **Transaction History** — Complete payment history with Stellar explorer links
- **Sidebar Drawer** — User profile, navigation, logout

### Architecture

```
nextjs-app/
├── public/              # Static assets (images, icons from original)
├── src/
│   ├── app/
│   │   ├── layout.tsx   # Root layout (server component)
│   │   ├── globals.css  # Tailwind base styles
│   │   └── page.tsx     # Entry → AuthGate
│   ├── components/
│   │   ├── AuthGate.tsx          # Login check (replaces Flutter Observer)
│   │   ├── DashboardShell.tsx    # Drawer + page router
│   │   ├── login/
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── LoginForm.tsx
│   │   │   └── LoginTopImage.tsx
│   │   └── pages/
│   │       ├── HomePage.tsx
│   │       ├── ContactPage.tsx
│   │       ├── SendMoneyPage.tsx
│   │       ├── MyQrPage.tsx
│   │       ├── CreateTokenPage.tsx
│   │       └── ScannerPage.tsx
│   └── lib/
│       ├── stellar.ts   # Stellar SDK helper (singleton)
│       ├── supabase.ts  # Supabase client
│       ├── store.ts     # Zustand global state
│       ├── constants.ts # Design tokens
│       └── cn.ts        # clsx + tailwind-merge
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.mjs
└── .env.local.example
```

---

## Technical Details

### USDTEST Stablecoin

The application uses a custom USDTEST token on Stellar testnet:
- **Asset Code:** `USDTEST`
- **Issuer:** `GDKZQNSILHOACAWDOPH2WV6DKJXX3PE56MIQPQ2H2NUPEZNIPSWHGBGZ`
- **Exchange Rate:** 1 USDTEST = 2,580 TSh (Tanzanian Shillings)

### Network Information

- **Network:** Stellar Testnet
- **Horizon API:** `https://horizon-testnet.stellar.org`
- **Friendbot:** `https://friendbot.stellar.org` (for funding test accounts)

### Known Limitations

- **Trustline Requirement:** Recipients must have a USDTEST trustline before receiving payments
- **Testnet Only:** This application is configured for Stellar testnet and should not be used with real funds
- **Simulated Fiat:** On-ramp and off-ramp features simulate fiat currency conversion for demonstration purposes

---

## Development

### Type Checking

```bash
npx tsc --noEmit
```

### Building for Production

```bash
npm run build
```

### Deployment

The application can be deployed to any Next.js-compatible hosting platform (Vercel, Netlify, etc.). Ensure environment variables are properly configured in your hosting platform's settings.

---

## License

This project is for educational and demonstration purposes.
