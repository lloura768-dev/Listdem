import http from "http";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { env } from "./config/env";
import { connectDatabase, disconnectDatabase, getDatabaseMode } from "./config/db";
import { initSocketServer, getOnlineSellersCount } from "./sockets/socketManager";
import { seedDatabaseIfEmpty } from "./seed/seedData";
import authRoutes from "./routes/auth";
import requestRoutes from "./routes/requests";
import pitchRoutes from "./routes/pitches";
import { BuyRequest } from "./models/BuyRequest";
import { Pitch } from "./models/Pitch";

const app = express();

app.use(
  cors({
    origin: [env.CLIENT_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", async (_req: Request, res: Response) => {
  const [onlineSellers, openRequests, totalPitches] = await Promise.all([
    getOnlineSellersCount(),
    BuyRequest.countDocuments({ status: "open" }),
    Pitch.countDocuments({ status: { $ne: "withdrawn" } }),
  ]);

  res.json({
    status: "ok",
    service: "listdem-api",
    databaseMode: getDatabaseMode(),
    stats: {
      onlineSellers,
      openRequests,
      totalPitches,
    },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/pitches", pitchRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[Server] Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  await connectDatabase();
  await seedDatabaseIfEmpty();

  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`[Server] Listdem API + Socket.IO listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    console.log("\n[Server] Shutting down...");
    httpServer.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((err) => {
  console.error("[Server] Failed to boot:", err);
  process.exit(1);
});
