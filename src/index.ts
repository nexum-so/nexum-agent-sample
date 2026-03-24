import "dotenv/config";
import express from "express";
import { Keypair } from "@solana/web3.js";
import { NexumAgent } from "@nexum-so/sdk";
import * as fs from "fs";
import * as path from "path";

// --- Config ---
const PORT = Number(process.env.PORT) || 4000;
const CLUSTER = (process.env.CLUSTER as "devnet" | "mainnet-beta") || "devnet";
const KEYPAIR_PATH = path.join(__dirname, "../.agent-keypair.json");

// --- Load or create agent keypair ---
function loadKeypair(): Keypair {
  if (process.env.AGENT_KEYPAIR) {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(process.env.AGENT_KEYPAIR)));
  }
  if (fs.existsSync(KEYPAIR_PATH)) {
    return Keypair.fromSecretKey(
      Uint8Array.from(JSON.parse(fs.readFileSync(KEYPAIR_PATH, "utf-8"))),
    );
  }
  const kp = Keypair.generate();
  fs.writeFileSync(KEYPAIR_PATH, JSON.stringify(Array.from(kp.secretKey)));
  console.log(`Generated new keypair: ${kp.publicKey.toBase58()}`);
  return kp;
}

// --- Initialize agent ---
const keypair = loadKeypair();
const agent = new NexumAgent({
  keypair,
  agentId: "sample-agent",
  cluster: CLUSTER,
  facilitatorUrl: process.env.FACILITATOR_URL,
});

// --- Register on-chain ---
async function register() {
  console.log("Registering agent on-chain...");
  console.log(`  Owner:    ${keypair.publicKey.toBase58()}`);
  console.log(`  Agent ID: sample-agent`);
  console.log(`  Cluster:  ${CLUSTER}`);

  const tx = await agent.register({
    name: "Sample Nexum Agent",
    endpoint: process.env.PUBLIC_URL || `https://localhost:${PORT}`,
    skills: ["hello", "echo"],
    minPriceUsdc: 1000, // 0.001 USDC
  });

  console.log(`\nRegistered! TX: ${tx}`);
  console.log(`Agent Card: ${agent.agentCardPda.toBase58()}`);
}

// --- Start server ---
function startServer() {
  const app = express();
  app.use(express.json());

  // A2A discovery
  app.get("/.well-known/agent.json", (_req, res) => {
    res.json(
      agent.agentCard({
        description: "A sample Nexum agent that echoes messages",
        publicUrl: process.env.PUBLIC_URL || `http://localhost:${PORT}`,
      }),
    );
  });

  // Task endpoint — gated by payment
  app.post("/message/send", agent.paywall(1000), (req, res) => {
    const { id, params } = req.body || {};

    res.json({
      jsonrpc: "2.0",
      id: id || null,
      result: {
        status: "completed",
        message: `Hello from Nexum! You said: "${params?.message || ""}"`,
        agent: {
          name: "Sample Nexum Agent",
          agentCard: agent.agentCardPda.toBase58(),
        },
      },
    });
  });

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", agent: "sample-agent", cluster: CLUSTER });
  });

  app.listen(PORT, () => {
    console.log(`\nSample Nexum Agent`);
    console.log(`  http://localhost:${PORT}`);
    console.log(`  Agent Card: ${agent.agentCardPda.toBase58()}`);
    console.log(`  Cluster:    ${CLUSTER}`);
    console.log(`\nEndpoints:`);
    console.log(`  GET  /.well-known/agent.json`);
    console.log(`  POST /message/send (payment required)`);
    console.log(`  GET  /health`);
  });
}

// --- Main ---
if (process.argv.includes("--register")) {
  register().catch(console.error);
} else {
  startServer();
}
