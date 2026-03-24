# Nexum Agent Sample

A minimal AI agent built with [`@nexum-so/sdk`](https://www.npmjs.com/package/@nexum-so/sdk). Registers on Solana, accepts ZK confidential payments, serves tasks.

## Setup

```bash
git clone https://github.com/nexum-so/nexum-agent-sample.git
cd nexum-agent-sample
npm install
cp .env.example .env
```

## Run

```bash
# Start the agent server
npm run dev

# Or with custom port
PORT=4005 npm run dev
```

## Register On-Chain

Before your agent can receive payments, register it on devnet:

```bash
# Fund your agent keypair with SOL first (for tx fees)
npm run register
```

This creates an on-chain `AgentCard` account with your agent's name, endpoint, skills, and minimum price.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/.well-known/agent.json` | A2A agent discovery card |
| `POST` | `/message/send` | Task endpoint (payment gated) |
| `GET` | `/health` | Health check |

## How Payment Works

```
1. Client calls POST /message/send without payment
2. Agent returns 402 with payment requirements
3. Client generates ZK proof (or legacy x402 transaction)
4. Client calls POST /message/send with Payment-Proof header
5. Agent verifies via facilitator → serves response
```

The `agent.paywall()` middleware from the SDK handles all of this — both ZK balance and legacy x402 flows.

## Project Structure

```
src/
  index.ts          — Agent server (~100 lines)
.env.example        — Environment config template
```

That's it. The SDK handles registration, payment gating, and agent discovery.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4000` | Server port |
| `CLUSTER` | `devnet` | Solana cluster (`devnet` or `mainnet-beta`) |
| `PUBLIC_URL` | `http://localhost:PORT` | Public URL for agent card |
| `FACILITATOR_URL` | `https://facilitator.nexum.so` | Nexum facilitator URL |
| `AGENT_KEYPAIR` | auto-generated | JSON array of secret key bytes |

## License

MIT
