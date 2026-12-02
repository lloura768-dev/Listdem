import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { BuyRequest, CATEGORIES } from "../models/BuyRequest";
import { Pitch } from "../models/Pitch";
import { User } from "../models/User";
import { AuthRequest, requireAuth, requireRole } from "../middleware/auth";
import {
  emitNewRequestDispatch,
  emitRequestStatusChanged,
  getOnlineSellersCount,
} from "../sockets/socketManager";

const router = Router();

const createRequestSchema = z
  .object({
    title: z.string().min(3, "Tell sellers what you want (at least 3 characters)").max(140),
    description: z.string().min(8, "Add a brief description so sellers can pitch accurately").max(1200),
    category: z.string().min(2).max(60),
    budgetMin: z.coerce.number().min(1, "Minimum budget must be at least $1"),
    budgetMax: z.coerce.number().min(1, "Maximum budget must be at least $1"),
    condition: z.enum(["any", "new", "like-new", "used"]).default("any"),
    urgency: z.enum(["asap", "today", "this-week"]).default("asap"),
    location: z.string().min(2, "Location is required").max(120),
    deliveryMode: z.enum(["delivery", "pickup", "either"]).default("delivery"),
  })
  .refine((data) => data.budgetMax >= data.budgetMin, {
    message: "Max budget must be greater than or equal to min budget",
    path: ["budgetMax"],
  });

const updateStatusSchema = z.object({
  status: z.enum(["fulfilled", "cancelled"]),
});

export function serializeRequest(doc: any) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const buyer = obj.buyerId && typeof obj.buyerId === "object" && obj.buyerId._id ? obj.buyerId : null;
  const acceptedPitch =
    obj.acceptedPitchId && typeof obj.acceptedPitchId === "object" && obj.acceptedPitchId._id
      ? obj.acceptedPitchId
      : null;

  return {
    id: obj._id.toString(),
    title: obj.title,
    description: obj.description,
    category: obj.category,
    budgetMin: obj.budgetMin,
    budgetMax: obj.budgetMax,
    condition: obj.condition,
    urgency: obj.urgency,
    location: obj.location,
    deliveryMode: obj.deliveryMode,
    status: obj.status,
    pitchCount: obj.pitchCount ?? 0,
    expiresAt: obj.expiresAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    buyerId: buyer ? buyer._id.toString() : obj.buyerId?.toString(),
    buyer: buyer
      ? {
          id: buyer._id.toString(),
          name: buyer.name,
          location: buyer.location,
        }
      : undefined,
    acceptedPitchId: acceptedPitch
      ? acceptedPitch._id.toString()
      : obj.acceptedPitchId
      ? obj.acceptedPitchId.toString()
      : null,
    acceptedPitch: acceptedPitch ? serializePitch(acceptedPitch) : undefined,
  };
}

export function serializePitch(doc: any) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const seller =
    obj.sellerId && typeof obj.sellerId === "object" && obj.sellerId._id ? obj.sellerId : null;
  const reqObj =
    obj.requestId && typeof obj.requestId === "object" && obj.requestId._id ? obj.requestId : null;

  return {
    id: obj._id.toString(),
    requestId: reqObj ? reqObj._id.toString() : obj.requestId?.toString(),
    sellerId: seller ? seller._id.toString() : obj.sellerId?.toString(),
    price: obj.price,
    etaMinutes: obj.etaMinutes,
    condition: obj.condition,
    deliveryMode: obj.deliveryMode,
    message: obj.message,
    status: obj.status,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    seller: seller
      ? {
          id: seller._id.toString(),
          name: seller.name,
          location: seller.location,
          isOnline: seller.isOnline,
          sellerProfile: seller.sellerProfile,
        }
      : undefined,
    request: reqObj ? serializeRequest(reqObj) : undefined,
  };
}

router.get("/categories", (_req: Request, res: Response) => {
  res.json({ categories: CATEGORIES });
});

router.get("/", async (req: Request, res: Response) => {
  try {
    const { status, category, urgency, search } = req.query;
    const filter: Record<string, unknown> = {};

    if (status && typeof status === "string" && status !== "all") {
      filter.status = status;
    }
    if (category && typeof category === "string" && category !== "all") {
      filter.category = category;
    }
    if (urgency && typeof urgency === "string" && urgency !== "all") {
      filter.urgency = urgency;
    }
    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
    }

    const [docs, onlineSellersCount] = await Promise.all([
      BuyRequest.find(filter)
        .populate("buyerId", "name location")
        .populate({
          path: "acceptedPitchId",
          populate: { path: "sellerId", select: "name location isOnline sellerProfile" },
        })
        .sort({ createdAt: -1 })
        .limit(60),
      getOnlineSellersCount(),
    ]);

    res.json({
      requests: docs.map(serializeRequest),
      onlineSellersCount,
    });
  } catch (err) {
    console.error("[Requests] List error:", err);
    res.status(500).json({ error: "Failed to fetch buy requests" });
  }
});

router.get("/mine", requireAuth, requireRole("buyer"), async (req: AuthRequest, res: Response) => {
  try {
    const docs = await BuyRequest.find({ buyerId: req.user!._id })
      .populate("buyerId", "name location")
      .populate({
        path: "acceptedPitchId",
        populate: { path: "sellerId", select: "name location isOnline sellerProfile" },
      })
      .sort({ createdAt: -1 });

    res.json({ requests: docs.map(serializeRequest) });
  } catch (err) {
    console.error("[Requests] Mine error:", err);
    res.status(500).json({ error: "Failed to fetch your requests" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid request ID" });
      return;
    }

    const [doc, pitches, onlineSellersCount] = await Promise.all([
      BuyRequest.findById(id)
        .populate("buyerId", "name location")
        .populate({
          path: "acceptedPitchId",
          populate: { path: "sellerId", select: "name location isOnline sellerProfile" },
        }),
      Pitch.find({ requestId: id, status: { $ne: "withdrawn" } })
        .populate("sellerId", "name location isOnline sellerProfile")
        .sort({ createdAt: -1 }),
      getOnlineSellersCount(),
    ]);

    if (!doc) {
      res.status(404).json({ error: "Buy request not found" });
      return;
    }

    res.json({
      request: serializeRequest(doc),
      pitches: pitches.map(serializePitch),
      onlineSellersCount,
    });
  } catch (err) {
    console.error("[Requests] Detail error:", err);
    res.status(500).json({ error: "Failed to fetch request details" });
  }
});

router.post("/", requireAuth, requireRole("buyer"), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = createRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message || "Invalid request payload" });
      return;
    }

    const created = await BuyRequest.create({
      ...parsed.data,
      buyerId: req.user!._id,
    });

    const populated = await BuyRequest.findById(created._id).populate("buyerId", "name location");
    const serialized = serializeRequest(populated);

    // Broadcast live to all online sellers (Uber-style dispatch!)
    emitNewRequestDispatch(serialized);

    res.status(201).json({ request: serialized });
  } catch (err) {
    console.error("[Requests] Create error:", err);
    res.status(500).json({ error: "Failed to broadcast buy request" });
  }
});

router.patch(
  "/:id/status",
  requireAuth,
  requireRole("buyer"),
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ error: "Invalid request ID" });
        return;
      }

      const parsed = updateStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid status value" });
        return;
      }

      const requestDoc = await BuyRequest.findById(id);
      if (!requestDoc) {
        res.status(404).json({ error: "Buy request not found" });
        return;
      }
      if (requestDoc.buyerId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ error: "Only the buyer who posted this request can update it" });
        return;
      }

      const nextStatus = parsed.data.status;
      if (nextStatus === "cancelled" && requestDoc.status !== "open") {
        res.status(400).json({ error: "Only open requests can be cancelled" });
        return;
      }
      if (nextStatus === "fulfilled" && requestDoc.status !== "matched") {
        res.status(400).json({ error: "Only matched requests can be marked as fulfilled" });
        return;
      }

      requestDoc.status = nextStatus;
      await requestDoc.save();

      if (nextStatus === "cancelled") {
        await Pitch.updateMany(
          { requestId: requestDoc._id, status: "pending" },
          { $set: { status: "declined" } }
        );
      } else if (nextStatus === "fulfilled" && requestDoc.acceptedPitchId) {
        const acceptedPitch = await Pitch.findById(requestDoc.acceptedPitchId);
        if (acceptedPitch) {
          await User.findByIdAndUpdate(acceptedPitch.sellerId, {
            $inc: { "sellerProfile.completedDeals": 1 },
          });
        }
      }

      const populated = await BuyRequest.findById(requestDoc._id)
        .populate("buyerId", "name location")
        .populate({
          path: "acceptedPitchId",
          populate: { path: "sellerId", select: "name location isOnline sellerProfile" },
        });
      const serialized = serializeRequest(populated);
      emitRequestStatusChanged(requestDoc._id.toString(), serialized);

      res.json({ request: serialized });
    } catch (err) {
      console.error("[Requests] Status update error:", err);
      res.status(500).json({ error: "Failed to update request status" });
    }
  }
);

export default router;
