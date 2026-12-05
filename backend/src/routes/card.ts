import express, { Router } from "express";
import crypto from "crypto";
import Stripe from "stripe";
import { PrismaClient } from "@prisma/client";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();
const prisma = new PrismaClient();

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");
}

async function fulfillCardOrder(orderId: string) {
  const payment = await prisma.cardPayment.findUnique({ where: { orderId } });
  if (!payment || payment.status === "CONFIRMED") return;

  await prisma.cardPayment.update({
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

// POST /card/checkout - Create Stripe credit card checkout session (PPV or SUB)
router.post("/checkout", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { paymentType, targetId, amountUsd, title } = req.body;
    const userId = req.user!.id;
    const orderId = `velvet_card_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    const payment = await prisma.cardPayment.create({
      data: {
        orderId,
        userId,
        paymentType,
        targetId,
        amountUsd: Number(amountUsd),
        status: "PENDING",
      },
    });

    // If Stripe key is not configured yet, return sandbox confirmation mode like crypto.ts
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.startsWith("sk_test_your")) {
      return res.json({
        orderId: payment.orderId,
        mode: "SANDBOX",
        checkoutUrl: `${process.env.FRONTEND_URL || "http://localhost:3000"}/feed?demo_confirm_card=${payment.orderId}`,
      });
    }

    const stripe = getStripe();
    const isSub = paymentType === "SUB";
    const unitAmount = Math.round(Number(amountUsd) * 100);

    const session = await stripe.checkout.sessions.create({
      mode: isSub ? "subscription" : "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: title || (isSub ? "Velvet VIP Subscription" : "Velvet Exclusive Post Unlock"),
            },
            unit_amount: unitAmount,
            ...(isSub ? { recurring: { interval: "month" } } : {}),
          },
          quantity: 1,
        },
      ],
      metadata: { orderId, userId, paymentType, targetId },
      success_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/feed?paid=true`,
      cancel_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/feed?canceled=true`,
    });

    await prisma.cardPayment.update({
      where: { orderId },
      data: { stripeSessionId: session.id, checkoutUrl: session.url },
    });

    res.json({ orderId, mode: "LIVE", checkoutUrl: session.url });
  } catch (err) {
    console.error("Card checkout error:", err);
    res.status(500).json({ error: "Failed to create credit card checkout session" });
  }
});

// POST /card/webhook - Stripe Webhook (must receive raw body)
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const stripe = getStripe();
      const sig = req.headers["stripe-signature"] as string;
      let event: Stripe.Event;

      if (process.env.STRIPE_WEBHOOK_SECRET && sig) {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      } else {
        event = JSON.parse(req.body.toString());
      }

      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;
        if (orderId) {
          await fulfillCardOrder(orderId);
        }
      } else if (event.type === "invoice.paid") {
        const invoice = event.data.object as any;
        const orderId = invoice.subscription_details?.metadata?.orderId;
        if (orderId) {
          await fulfillCardOrder(orderId);
        }
      }

      res.json({ received: true });
    } catch (err: any) {
      console.error("Stripe webhook error:", err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
    }
  }
);

// POST /card/sandbox-confirm/:orderId - Instant unlock when testing without live Stripe keys
router.post("/sandbox-confirm/:orderId", requireAuth, async (req: AuthRequest, res) => {
  if (process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.startsWith("sk_test_your")) {
    return res.status(403).json({ error: "Sandbox confirmation disabled in production" });
  }
  await fulfillCardOrder(req.params.orderId);
  res.json({ success: true });
});

export default router;
