import { Router } from "express";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { resolvePayment, PricingError } from "../utils/pricing";

const router = Router();
const prisma = new PrismaClient();

const ALLOWED_CURRENCIES = ["usdcbase", "usdttrc20", "btc", "eth", "sol"];

function isCryptoSandbox() {
  const key = process.env.NOWPAYMENTS_API_KEY;
  return !key || key === "your-nowpayments-api-key";
}

function frontendUrl() {
  return process.env.FRONTEND_URL || "http://localhost:3000";
}

async function fulfillOrder(orderId: string) {
  const payment = await prisma.cryptoPayment.findUnique({ where: { orderId } });
  if (!payment || payment.status === "CONFIRMED") return;

  await prisma.cryptoPayment.update({
    where: { orderId },
    data: { status: "CONFIRMED" },
  });

  if (payment.paymentType === "PPV") {
    await prisma.postUnlock.upsert({
      where: { userId_postId: { userId: payment.userId, postId: payment.targetId } },
      update: {},
      create: { userId: payment.userId, postId: payment.targetId, amount: payment.amountUsd },
    });
  } else if (payment.paymentType === "SUB") {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await prisma.subscription.upsert({
      where: { subscriberId_creatorId: { subscriberId: payment.userId, creatorId: payment.targetId } },
      update: { status: "ACTIVE", expiresAt },
      create: { subscriberId: payment.userId, creatorId: payment.targetId, status: "ACTIVE", expiresAt },
    });
  }
}

// POST /crypto/checkout - Create crypto invoice (NOWPayments default, 300+ coins, 0.5% fee)
router.post("/checkout", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { paymentType, targetId, currency = "usdcbase", title } = req.body;
    const coin = String(currency).toLowerCase();
    if (!ALLOWED_CURRENCIES.includes(coin)) {
      return res.status(400).json({ error: "Unsupported currency" });
    }

    const pricing = await resolvePayment(prisma, paymentType, targetId);
    const userId = req.user!.id;
    const orderId = `velvet_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    const payment = await prisma.cryptoPayment.create({
      data: {
        orderId,
        userId,
        paymentType: pricing.paymentType,
        targetId: pricing.targetId,
        amountUsd: pricing.amountUsd,
        currency: coin.toUpperCase(),
        status: "PENDING",
      },
    });

    // If API key is not configured yet, return a local demo confirmation URL
    if (isCryptoSandbox()) {
      return res.json({
        orderId: payment.orderId,
        mode: "SANDBOX",
        amountUsd: pricing.amountUsd,
        checkoutUrl: `${frontendUrl()}/feed?demo_confirm_order=${payment.orderId}`,
      });
    }

    const npRes = await fetch("https://api.nowpayments.io/v1/invoice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.NOWPAYMENTS_API_KEY!,
      },
      body: JSON.stringify({
        price_amount: pricing.amountUsd,
        price_currency: "usd",
        pay_currency: coin,
        ipn_callback_url: `${process.env.PUBLIC_BACKEND_URL}/crypto/webhook`,
        order_id: orderId,
        order_description: title || `Velvet ${pricing.paymentType} Access`,
        success_url: `${frontendUrl()}/feed?paid=true`,
        cancel_url: `${frontendUrl()}/feed?canceled=true`,
      }),
    });

    const invoice: any = await npRes.json().catch(() => ({}));
    if (!npRes.ok || !invoice.invoice_url) {
      console.error("NOWPayments invoice error:", invoice);
      await prisma.cryptoPayment.update({ where: { orderId }, data: { status: "FAILED" } });
      return res.status(502).json({ error: "Failed to create crypto payment invoice" });
    }

    await prisma.cryptoPayment.update({
      where: { orderId },
      data: { checkoutUrl: invoice.invoice_url },
    });

    res.json({ orderId, mode: "LIVE", amountUsd: pricing.amountUsd, checkoutUrl: invoice.invoice_url });
  } catch (err) {
    if (err instanceof PricingError) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error("Crypto checkout error:", err);
    res.status(500).json({ error: "Failed to create crypto payment invoice" });
  }
});

// POST /crypto/webhook - IPN Callback from NOWPayments
router.post("/webhook", async (req, res) => {
  try {
    const ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
    if (!ipnSecret) {
      return res.status(400).send("Crypto IPN secret is not configured");
    }

    const signature = req.headers["x-nowpayments-sig"] as string | undefined;
    if (!signature) {
      return res.status(401).send("Missing IPN signature");
    }

    const sorted = Object.keys(req.body)
      .sort()
      .reduce((acc: any, key) => {
        acc[key] = req.body[key];
        return acc;
      }, {});
    const hmac = crypto
      .createHmac("sha512", ipnSecret)
      .update(JSON.stringify(sorted))
      .digest("hex");

    const sigBuf = Buffer.from(signature);
    const hmacBuf = Buffer.from(hmac);
    if (sigBuf.length !== hmacBuf.length || !crypto.timingSafeEqual(sigBuf, hmacBuf)) {
      return res.status(401).send("Invalid IPN signature");
    }

    const { payment_status, order_id } = req.body;
    if (payment_status === "finished" || payment_status === "confirmed") {
      await fulfillOrder(order_id);
    }
    res.sendStatus(200);
  } catch {
    res.sendStatus(500);
  }
});

// POST /crypto/sandbox-confirm/:orderId - Instant unlock when testing without live API keys
router.post("/sandbox-confirm/:orderId", requireAuth, async (req: AuthRequest, res) => {
  if (!isCryptoSandbox()) {
    return res.status(403).json({ error: "Sandbox confirmation disabled in production" });
  }

  const payment = await prisma.cryptoPayment.findUnique({ where: { orderId: String(req.params.orderId) } });
  if (!payment || payment.userId !== req.user!.id) {
    return res.status(404).json({ error: "Order not found" });
  }

  await fulfillOrder(payment.orderId);
  res.json({ success: true });
});

export default router;
