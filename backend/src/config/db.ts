import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "./env";

let memoryServer: MongoMemoryServer | null = null;
let databaseMode: "external" | "memory" = "external";

export function getDatabaseMode() {
  return databaseMode;
}

export async function connectDatabase(): Promise<void> {
  if (env.MONGODB_URI) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 4000,
      });
      databaseMode = "external";
      console.log("[DB] Connected to MongoDB via MONGODB_URI");
      return;
    } catch (err) {
      console.warn(
        "[DB] Could not reach MONGODB_URI — falling back to in-memory MongoDB:",
        err instanceof Error ? err.message : err
      );
    }
  } else {
    console.log("[DB] No MONGODB_URI configured — starting automatic in-memory MongoDB...");
  }

  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri("listdem");
  await mongoose.connect(uri);
  databaseMode = "memory";
  console.log(`[DB] Connected to in-memory MongoDB at ${uri}`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
