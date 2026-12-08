import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth, requireCreator, AuthRequest } from "../middleware/auth";

const router = Router();
const prisma = new PrismaClient();

router.get("/feed", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const [activeSubs, unlockedPosts, rawPosts] = await Promise.all([
      prisma.subscription.findMany({
        where: { subscriberId: userId, status: "ACTIVE", expiresAt: { gt: new Date() } },
        select: { creatorId: true },
      }),
      prisma.postUnlock.findMany({
        where: { userId },
        select: { postId: true },
      }),
      prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          creator: {
            select: { id: true, username: true, avatarUrl: true, subscriptionPrice: true },
          },
          _count: { select: { likes: true } },
          likes: { where: { userId }, select: { id: true } },
        },
      }),
    ]);

    const subCreatorIds = new Set(activeSubs.map((s) => s.creatorId));
    const unlockedIds = new Set(unlockedPosts.map((u) => u.postId));

    const posts = rawPosts.map((post) => {
      const isOwner = post.creatorId === userId;
      const isSubscribed = subCreatorIds.has(post.creatorId);
      const isUnlockedPPV = unlockedIds.has(post.id);

      const hasAccess =
        isOwner ||
        (!post.isExclusive && !post.ppvPrice) ||
        (post.isExclusive && !post.ppvPrice && isSubscribed) ||
        (post.ppvPrice !== null && isUnlockedPPV);

      return {
        id: post.id,
        creator: post.creator,
        createdAt: post.createdAt,
        mediaType: post.mediaType,
        isExclusive: post.isExclusive,
        ppvPrice: post.ppvPrice,
        isLocked: !hasAccess,
        isSubscribed,
        likeCount: post._count.likes,
        isLiked: post.likes.length > 0,
        caption: hasAccess ? post.caption : post.teaserText || "Subscribe or unlock with crypto to view this exclusive post.",
        mediaUrl: hasAccess ? post.mediaUrl : null,
      };
    });

    res.json({ posts });
  } catch {
    res.status(500).json({ error: "Failed to load feed" });
  }
});

router.post("/", requireAuth, requireCreator, async (req: AuthRequest, res) => {
  try {
    const { caption, teaserText, mediaUrl, mediaType, isExclusive, ppvPrice } = req.body;
    if (!caption) return res.status(400).json({ error: "Caption is required" });

    const post = await prisma.post.create({
      data: {
        creatorId: req.user!.id,
        caption,
        teaserText: teaserText || null,
        mediaUrl: mediaUrl || null,
        mediaType: mediaType || "IMAGE",
        isExclusive: Boolean(isExclusive),
        ppvPrice: ppvPrice ? Number(ppvPrice) : null,
      },
    });
    res.status(201).json({ post });
  } catch {
    res.status(500).json({ error: "Failed to create post" });
  }
});

router.post("/:id/like", requireAuth, async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.like.findUnique({
      where: { userId_postId: { userId: req.user!.id, postId: String(req.params.id) } },
    });
    if (existing) {
      await prisma.like.delete({ where: { id: existing.id } });
      return res.json({ liked: false });
    }
    await prisma.like.create({
      data: { userId: req.user!.id, postId: String(req.params.id) },
    });
    res.json({ liked: true });
  } catch {
    res.status(500).json({ error: "Failed to toggle like" });
  }
});

export default router;
