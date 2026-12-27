import { PrismaClient } from "@prisma/client";

export class PricingError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface ResolvedPayment {
  paymentType: "PPV" | "SUB";
  targetId: string;
  amountUsd: number;
}

/**
 * Look up the real price of a PPV post or a creator subscription.
 * Never trust an amount sent by the client.
 */
export async function resolvePayment(
  prisma: PrismaClient,
  paymentType: unknown,
  targetId: unknown
): Promise<ResolvedPayment> {
  if (typeof targetId !== "string" || !targetId) {
    throw new PricingError(400, "targetId is required");
  }

  if (paymentType === "PPV") {
    const post = await prisma.post.findUnique({ where: { id: targetId } });
    if (!post) throw new PricingError(404, "Post not found");
    if (!post.ppvPrice || post.ppvPrice <= 0) {
      throw new PricingError(400, "This post is not pay-per-view");
    }
    return { paymentType: "PPV", targetId: post.id, amountUsd: post.ppvPrice };
  }

  if (paymentType === "SUB") {
    const creator = await prisma.user.findUnique({ where: { id: targetId } });
    if (!creator) throw new PricingError(404, "Creator not found");
    if (!creator.isCreator) throw new PricingError(400, "This user is not a creator");
    if (!creator.subscriptionPrice || creator.subscriptionPrice <= 0) {
      throw new PricingError(400, "This creator has no subscription price");
    }
    return { paymentType: "SUB", targetId: creator.id, amountUsd: creator.subscriptionPrice };
  }

  throw new PricingError(400, "paymentType must be PPV or SUB");
}
