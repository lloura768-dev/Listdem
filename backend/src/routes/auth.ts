import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User, toPublicUser } from "../models/User";
import { AuthRequest, requireAuth, requireRole, signToken } from "../middleware/auth";
import { syncSellerSocketRoom } from "../sockets/socketManager";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["buyer", "seller"]),
  location: z.string().min(2).max(100).optional(),
  storeName: z.string().max(100).optional(),
  categories: z.array(z.string()).optional(),
  bio: z.string().max(400).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const sellerStatusSchema = z.object({
  isOnline: z.boolean().optional(),
  location: z.string().min(2).max(100).optional(),
  storeName: z.string().min(2).max(100).optional(),
  categories: z.array(z.string()).optional(),
  bio: z.string().max(400).optional(),
});

router.post("/register", async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message || "Invalid registration data" });
      return;
    }

    const { name, email, password, role, location, storeName, categories, bio } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      isOnline: role === "seller",
      location: location?.trim() || "Downtown Metro",
      sellerProfile:
        role === "seller"
          ? {
              storeName: storeName?.trim() || `${name.trim()}'s Store`,
              categories: categories && categories.length > 0 ? categories : ["Electronics", "Other"],
              bio: bio?.trim() || "Fast local fulfillment and competitive pitches on Listdem.",
              rating: 5.0,
              completedDeals: 0,
              avgEtaMinutes: 25,
            }
          : undefined,
    });

    if (role === "seller") {
      await syncSellerSocketRoom(user._id.toString(), true);
    }

    const token = signToken(user);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error("[Auth] Register error:", err);
    res.status(500).json({ error: "Failed to create account" });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please provide a valid email and password" });
      return;
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error("[Auth] Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/demo-accounts", async (_req: Request, res: Response) => {
  try {
    const demoEmails = [
      "buyer@listdem.app",
      "jordan@listdem.app",
      "seller@listdem.app",
      "quickmart@listdem.app",
      "solevault@listdem.app",
    ];
    const users = await User.find({ email: { $in: demoEmails } }).sort({ role: 1, name: 1 });
    res.json({ accounts: users.map(toPublicUser) });
  } catch (err) {
    console.error("[Auth] Demo accounts error:", err);
    res.status(500).json({ error: "Could not load demo accounts" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res: Response) => {
  res.json({ user: toPublicUser(req.user!) });
});

router.patch(
  "/seller/status",
  requireAuth,
  requireRole("seller"),
  async (req: AuthRequest, res: Response) => {
    try {
      const parsed = sellerStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || "Invalid status update" });
        return;
      }

      const user = req.user!;
      const { isOnline, location, storeName, categories, bio } = parsed.data;

      if (typeof isOnline === "boolean") {
        user.isOnline = isOnline;
      }
      if (location) {
        user.location = location.trim();
      }
      if (!user.sellerProfile) {
        user.sellerProfile = {
          storeName: `${user.name}'s Store`,
          categories: ["Electronics"],
          bio: "",
          rating: 5.0,
          completedDeals: 0,
          avgEtaMinutes: 25,
        };
      }
      if (storeName) user.sellerProfile.storeName = storeName.trim();
      if (categories) user.sellerProfile.categories = categories;
      if (typeof bio === "string") user.sellerProfile.bio = bio.trim();

      await user.save();
      await syncSellerSocketRoom(user._id.toString(), user.isOnline);

      res.json({ user: toPublicUser(user) });
    } catch (err) {
      console.error("[Auth] Seller status update error:", err);
      res.status(500).json({ error: "Failed to update seller status" });
    }
  }
);

export default router;
