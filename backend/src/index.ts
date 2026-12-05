import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import postRoutes from "./routes/posts";
import cryptoRoutes from "./routes/crypto";
import cardRoutes from "./routes/card";
import aiRoutes from "./routes/ai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Mount Stripe webhook before express.json() so raw body signature verification works
app.use("/card/webhook", cardRoutes);

app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok", app: "Velvet API" }));
app.use("/auth", authRoutes);
app.use("/posts", postRoutes);
app.use("/crypto", cryptoRoutes);
app.use("/card", cardRoutes);
app.use("/ai", aiRoutes);

app.listen(PORT, () => {
  console.log(`Velvet backend running on http://localhost:${PORT}`);
});
