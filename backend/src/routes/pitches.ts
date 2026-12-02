import { Router, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { BuyRequest } from "../models/BuyRequest";
import { Pitch } from "../models/Pitch";
import { AuthRequest, requireAuth, requireRole } from "../middleware/auth";
import { serializePitch, serializeRequest } from "./requests";
import {
  emitNewPitch,
  emitPitchAccepted,
  emitPitchWithdrawn,
} from "../sockets/socketManager";

const router = Router();

const createPitchSchema = z.object({
  price: z.coerce.number().min(1, "Offer price must be at least $1"),
  etaMinutes: z.coerce.number().min(5, "ETA must be at least 5 minutes").max(10080),
  condition: z.enum(["new", "like-new", "used"]).default("new"),
  deliveryMode: z.enum(["delivery", "pickup"]).default("delivery"),
  message: z.string().min(4, "Add a quick pitch note for the buyer").max(600),
});

router.get("/mine", requireAuth, requireRole("seller"), async (req: AuthRequest, res: Response) => {
  try {
    const pitches = await Pitch.find({ sellerId: req.user!._id })
      .populate("sellerId", "name location isOnline sellerProfile")
      .populate({
        path: "requestId",
        populate: { path: "buyerId", select: "name location" },
      })
      .sort({ createdAt: -1 });

    res.json({ pitches: pitches.map(serializePitch) });
  } catch (err) {
    console.error("[Pitches] Mine error:", err);
    res.status(500).json({ error: "Failed to load your pitches" });
  }
});

router.post(
  "/request/:requestId",
  requireAuth,
  requireRole("seller"),
  async (req: AuthRequest, res: Response) => {
    try {
      const { requestId } = req.params;
      if (!mongoose.isValidObjectId(requestId)) {
        res.status(400).json({ error: "Invalid request ID" });
        return;
      }

      const parsed = createPitchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || "Invalid pitch details" });
        return;
      }

      const buyRequest = await BuyRequest.findById(requestId);
      if (!buyRequest) {
        res.status(404).json({ error: "Buy request not found" });
        return;
      }
      if (buyRequest.status !== "open") {
        res.status(409).json({ error: "This buy request has already been matched or closed" });
        return;
      }

      // Check if seller already has an active pending pitch — if so, update it cleanly
      let pitch = await Pitch.findOne({
        requestId: buyRequest._id,
        sellerId: req.user!._id,
        status: "pending",
      });

      const isUpdate = Boolean(pitch);
      if (pitch) {
        pitch.price = parsed.data.price;
        pitch.etaMinutes = parsed.data.etaMinutes;
        pitch.condition = parsed.data.condition;
        pitch.deliveryMode = parsed.data.deliveryMode;
        pitch.message = parsed.data.message.trim();
        await pitch.save();
      } else {
        pitch = await Pitch.create({
          requestId: buyRequest._id,
          sellerId: req.user!._id,
          ...parsed.data,
          message: parsed.data.message.trim(),
        });
      }

      const activePitchCount = await Pitch.countDocuments({
        requestId: buyRequest._id,
        status: { $in: ["pending", "accepted"] },
      });
      buyRequest.pitchCount = activePitchCount;
      await buyRequest.save();

      const [populatedPitch, populatedRequest] = await Promise.all([
        Pitch.findById(pitch._id).populate("sellerId", "name location isOnline sellerProfile"),
        BuyRequest.findById(buyRequest._id).populate("buyerId", "name location"),
      ]);

      const serializedPitch = serializePitch(populatedPitch);
      const serializedRequest = serializeRequest(populatedRequest);

      emitNewPitch(
        buyRequest._id.toString(),
        buyRequest.buyerId.toString(),
        serializedPitch,
        serializedRequest
      );

      res.status(isUpdate ? 200 : 201).json({
        pitch: serializedPitch,
        request: serializedRequest,
        updated: isUpdate,
      });
    } catch (err) {
      console.error("[Pitches] Submit error:", err);
      res.status(500).json({ error: "Failed to send pitch" });
    }
  }
);

router.post(
  "/:pitchId/accept",
  requireAuth,
  requireRole("buyer"),
  async (req: AuthRequest, res: Response) => {
    try {
      const { pitchId } = req.params;
      if (!mongoose.isValidObjectId(pitchId)) {
        res.status(400).json({ error: "Invalid pitch ID" });
        return;
      }

      const pitch = await Pitch.findById(pitchId);
      if (!pitch) {
        res.status(404).json({ error: "Pitch not found" });
        return;
      }
      if (pitch.status !== "pending") {
        res.status(409).json({ error: "This pitch is no longer available" });
        return;
      }

      const buyRequest = await BuyRequest.findById(pitch.requestId);
      if (!buyRequest) {
        res.status(404).json({ error: "Associated buy request not found" });
        return;
      }
      if (buyRequest.buyerId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ error: "Only the buyer can accept a pitch on their request" });
        return;
      }
      if (buyRequest.status !== "open") {
        res.status(409).json({ error: "This buy request is already matched or closed" });
        return;
      }

      // Find competing pending pitches so we can notify those sellers
      const competingPitches = await Pitch.find({
        requestId: buyRequest._id,
        _id: { $ne: pitch._id },
        status: "pending",
      });
      const declinedSellerIds = competingPitches.map((p) => p.sellerId.toString());

      // Lock the deal atomically
      pitch.status = "accepted";
      await pitch.save();

      await Pitch.updateMany(
        { requestId: buyRequest._id, _id: { $ne: pitch._id }, status: "pending" },
        { $set: { status: "declined" } }
      );

      buyRequest.status = "matched";
      buyRequest.acceptedPitchId = pitch._id;
      await buyRequest.save();

      const [populatedPitch, populatedRequest] = await Promise.all([
        Pitch.findById(pitch._id).populate("sellerId", "name location isOnline sellerProfile"),
        BuyRequest.findById(buyRequest._id)
          .populate("buyerId", "name location")
          .populate({
            path: "acceptedPitchId",
            populate: { path: "sellerId", select: "name location isOnline sellerProfile" },
          }),
      ]);

      const serializedPitch = serializePitch(populatedPitch);
      const serializedRequest = serializeRequest(populatedRequest);

      emitPitchAccepted(
        buyRequest._id.toString(),
        pitch.sellerId.toString(),
        declinedSellerIds,
        serializedPitch,
        serializedRequest
      );

      res.json({
        pitch: serializedPitch,
        request: serializedRequest,
      });
    } catch (err) {
      console.error("[Pitches] Accept error:", err);
      res.status(500).json({ error: "Failed to accept pitch" });
    }
  }
);

router.patch(
  "/:pitchId/withdraw",
  requireAuth,
  requireRole("seller"),
  async (req: AuthRequest, res: Response) => {
    try {
      const { pitchId } = req.params;
      if (!mongoose.isValidObjectId(pitchId)) {
        res.status(400).json({ error: "Invalid pitch ID" });
        return;
      }

      const pitch = await Pitch.findById(pitchId);
      if (!pitch) {
        res.status(404).json({ error: "Pitch not found" });
        return;
      }
      if (pitch.sellerId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ error: "You can only withdraw your own pitches" });
        return;
      }
      if (pitch.status !== "pending") {
        res.status(409).json({ error: "Only pending pitches can be withdrawn" });
        return;
      }

      pitch.status = "withdrawn";
      await pitch.save();

      const activePitchCount = await Pitch.countDocuments({
        requestId: pitch.requestId,
        status: { $in: ["pending", "accepted"] },
      });
      const updatedRequest = await BuyRequest.findByIdAndUpdate(
        pitch.requestId,
        { $set: { pitchCount: activePitchCount } },
        { new: true }
      ).populate("buyerId", "name location");

      const serializedRequest = updatedRequest ? serializeRequest(updatedRequest) : null;
      if (serializedRequest) {
        emitPitchWithdrawn(pitch.requestId.toString(), pitch._id.toString(), serializedRequest);
      }

      res.json({ pitch: serializePitch(pitch), request: serializedRequest });
    } catch (err) {
      console.error("[Pitches] Withdraw error:", err);
      res.status(500).json({ error: "Failed to withdraw pitch" });
    }
  }
);

export default router;
