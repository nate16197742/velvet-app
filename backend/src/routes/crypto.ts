import { Router } from "express";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();
const prisma = new PrismaClient();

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
    const { paymentType, targetId, amountUsd, currency = "usdcbase", title } = req.body;
    const userId = req.user!.id;
    const orderId = `velvet_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    const payment = await prisma.cryptoPayment.create({
      data: {
        orderId,
        userId,
        paymentType,
        targetId,
        amountUsd: Number(amountUsd),
        currency: currency.toUpperCase(),
        status: "PENDING",
      },
    });

    // If API key is not configured yet, return a local demo confirmation URL
    if (!process.env.NOWPAYMENTS_API_KEY || process.env.NOWPAYMENTS_API_KEY === "your-nowpayments-api-key") {
      return res.json({
        orderId: payment.orderId,
        mode: "SANDBOX",
        checkoutUrl: `${process.env.FRONTEND_URL}/feed?demo_confirm_order=${payment.orderId}`,
      });
    }

    const npRes = await fetch("https://api.nowpayments.io/v1/invoice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.NOWPAYMENTS_API_KEY!,
      },
      body: JSON.stringify({
        price_amount: Number(amountUsd),
        price_currency: "usd",
        pay_currency: currency.toLowerCase(),
        ipn_callback_url: `${process.env.PUBLIC_BACKEND_URL}/crypto/webhook`,
        order_id: orderId,
        order_description: title || `Velvet ${paymentType} Access`,
        success_url: `${process.env.FRONTEND_URL}/feed?paid=true`,
        cancel_url: `${process.env.FRONTEND_URL}/feed?canceled=true`,
      }),
    });

    const invoice = await npRes.json();
    await prisma.cryptoPayment.update({
      where: { orderId },
      data: { checkoutUrl: invoice.invoice_url },
    });

    res.json({ orderId, mode: "LIVE", checkoutUrl: invoice.invoice_url });
  } catch (err) {
    console.error("Crypto checkout error:", err);
    res.status(500).json({ error: "Failed to create crypto payment invoice" });
  }
});

// POST /crypto/webhook - IPN Callback from NOWPayments
router.post("/webhook", async (req, res) => {
  try {
    const signature = req.headers["x-nowpayments-sig"] as string;
    if (process.env.NOWPAYMENTS_IPN_SECRET && signature) {
      const sorted = Object.keys(req.body)
        .sort()
        .reduce((acc: any, key) => {
          acc[key] = req.body[key];
          return acc;
        }, {});
      const hmac = crypto
        .createHmac("sha512", process.env.NOWPAYMENTS_IPN_SECRET)
        .update(JSON.stringify(sorted))
        .digest("hex");

      if (hmac !== signature) {
        return res.status(401).send("Invalid IPN signature");
      }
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

// POST /crypto/sandbox-confirm - Instant unlock when testing without live API keys
router.post("/sandbox-confirm/:orderId", requireAuth, async (req: AuthRequest, res) => {
  if (process.env.NOWPAYMENTS_API_KEY && process.env.NOWPAYMENTS_API_KEY !== "your-nowpayments-api-key") {
    return res.status(403).json({ error: "Sandbox confirmation disabled in production" });
  }
  await fulfillOrder(String(req.params.orderId));
  res.json({ success: true });
});

export default router;
