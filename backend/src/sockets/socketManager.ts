import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { env } from "../config/env";
import { verifyToken } from "../middleware/auth";
import { User } from "../models/User";

let io: SocketIOServer | null = null;

interface AuthedSocket extends Socket {
  data: {
    userId?: string;
    role?: "buyer" | "seller";
  };
}

export async function getOnlineSellersCount(): Promise<number> {
  return User.countDocuments({ role: "seller", isOnline: true });
}

export async function broadcastOnlineSellersCount(): Promise<number> {
  const count = await getOnlineSellersCount();
  io?.emit("stats:onlineSellers", { count });
  return count;
}

export async function syncSellerSocketRoom(userId: string, isOnline: boolean): Promise<void> {
  if (!io) return;
  const sockets = await io.in(`user:${userId}`).fetchSockets();
  for (const s of sockets) {
    if (isOnline) {
      s.join("online-sellers");
    } else {
      s.leave("online-sellers");
    }
  }
  await broadcastOnlineSellersCount();
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: [env.CLIENT_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
      methods: ["GET", "POST", "PATCH"],
      credentials: true,
    },
  });

  io.on("connection", async (socket: AuthedSocket) => {
    const token = socket.handshake.auth?.token as string | undefined;

    if (token) {
      try {
        const decoded = verifyToken(token);
        const user = await User.findById(decoded.userId);
        if (user) {
          socket.data.userId = user._id.toString();
          socket.data.role = user.role;
          socket.join(`user:${user._id.toString()}`);

          if (user.role === "seller" && user.isOnline) {
            socket.join("online-sellers");
          }
        }
      } catch {
        // Connect as guest observer if token is invalid/expired
      }
    }

    // Send immediate online sellers count on connect
    const count = await getOnlineSellersCount();
    socket.emit("stats:onlineSellers", { count });

    socket.on("request:join", (requestId: string) => {
      if (typeof requestId === "string" && requestId.trim()) {
        socket.join(`request:${requestId}`);
      }
    });

    socket.on("request:leave", (requestId: string) => {
      if (typeof requestId === "string" && requestId.trim()) {
        socket.leave(`request:${requestId}`);
      }
    });

    socket.on("seller:setOnline", async (isOnline: boolean) => {
      if (!socket.data.userId || socket.data.role !== "seller") return;
      await User.findByIdAndUpdate(socket.data.userId, { isOnline: Boolean(isOnline) });
      await syncSellerSocketRoom(socket.data.userId, Boolean(isOnline));
    });
  });

  return io;
}

export function emitNewRequestDispatch(requestPayload: unknown): void {
  if (!io) return;
  io.to("online-sellers").emit("request:dispatched", requestPayload);
  io.emit("request:created", requestPayload);
}

export function emitNewPitch(
  requestId: string,
  buyerId: string,
  pitchPayload: unknown,
  updatedRequestPayload: unknown
): void {
  if (!io) return;
  io.to(`request:${requestId}`).emit("pitch:new", {
    requestId,
    pitch: pitchPayload,
    request: updatedRequestPayload,
  });
  io.to(`user:${buyerId}`).emit("pitch:alert", {
    requestId,
    pitch: pitchPayload,
    request: updatedRequestPayload,
  });
  io.emit("request:updated", updatedRequestPayload);
}

export function emitPitchWithdrawn(
  requestId: string,
  pitchId: string,
  updatedRequestPayload: unknown
): void {
  if (!io) return;
  io.to(`request:${requestId}`).emit("pitch:withdrawn", {
    requestId,
    pitchId,
    request: updatedRequestPayload,
  });
  io.emit("request:updated", updatedRequestPayload);
}

export function emitPitchAccepted(
  requestId: string,
  winningSellerId: string,
  declinedSellerIds: string[],
  winningPitchPayload: unknown,
  updatedRequestPayload: unknown
): void {
  if (!io) return;
  io.to(`request:${requestId}`).emit("pitch:accepted", {
    requestId,
    pitch: winningPitchPayload,
    request: updatedRequestPayload,
  });
  io.to(`user:${winningSellerId}`).emit("deal:won", {
    requestId,
    pitch: winningPitchPayload,
    request: updatedRequestPayload,
  });
  for (const sellerId of declinedSellerIds) {
    io.to(`user:${sellerId}`).emit("pitch:declined", {
      requestId,
      request: updatedRequestPayload,
    });
  }
  io.emit("request:updated", updatedRequestPayload);
}

export function emitRequestStatusChanged(requestId: string, updatedRequestPayload: unknown): void {
  if (!io) return;
  io.to(`request:${requestId}`).emit("request:updated", updatedRequestPayload);
  io.emit("request:updated", updatedRequestPayload);
}
