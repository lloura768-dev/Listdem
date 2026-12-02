import bcrypt from "bcryptjs";
import { User } from "../models/User";
import { BuyRequest } from "../models/BuyRequest";
import { Pitch } from "../models/Pitch";

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return;

  console.log("[Seed] Empty database detected — seeding Listdem demo marketplace...");

  const passwordHash = await bcrypt.hash("demo1234", 10);

  const [alex, jordan, maya, quickmart, solevault] = await User.create([
    {
      name: "Alex Rivera",
      email: "buyer@listdem.app",
      passwordHash,
      role: "buyer",
      isOnline: false,
      location: "Downtown Metro",
    },
    {
      name: "Jordan Chen",
      email: "jordan@listdem.app",
      passwordHash,
      role: "buyer",
      isOnline: false,
      location: "Midtown West",
    },
    {
      name: "Maya Patel",
      email: "seller@listdem.app",
      passwordHash,
      role: "seller",
      isOnline: true,
      location: "Downtown Tech District",
      sellerProfile: {
        storeName: "Maya's Tech Hub",
        categories: ["Electronics", "Home & Living"],
        bio: "Authorized electronics stockist with 25-minute courier dispatch across metro.",
        rating: 4.94,
        completedDeals: 142,
        avgEtaMinutes: 22,
      },
    },
    {
      name: "Devon Brooks",
      email: "quickmart@listdem.app",
      passwordHash,
      role: "seller",
      isOnline: true,
      location: "Eastside Hub",
      sellerProfile: {
        storeName: "QuickMart Express",
        categories: ["Electronics", "Groceries & Essentials", "Home & Living", "Sports & Outdoors"],
        bio: "Same-hour delivery on gadgets, everyday essentials, and home gear.",
        rating: 4.82,
        completedDeals: 89,
        avgEtaMinutes: 30,
      },
    },
    {
      name: "Elena Gomez",
      email: "solevault@listdem.app",
      passwordHash,
      role: "seller",
      isOnline: true,
      location: "Arts District",
      sellerProfile: {
        storeName: "SoleVault Collective",
        categories: ["Fashion & Sneakers", "Sports & Outdoors"],
        bio: "Authenticated deadstock sneakers & streetwear delivered on demand.",
        rating: 4.97,
        completedDeals: 214,
        avgEtaMinutes: 35,
      },
    },
  ]);

  const [headphonesReq, sneakersReq, chargerReq, espressoReq] = await BuyRequest.create([
    {
      buyerId: alex._id,
      title: "Sony WH-1000XM5 Wireless Headphones (Midnight Black)",
      description:
        "Need a sealed or mint open-box pair before my evening flight. Must include original carrying case and USB-C cable.",
      category: "Electronics",
      budgetMin: 260,
      budgetMax: 325,
      condition: "new",
      urgency: "asap",
      location: "Downtown Metro",
      deliveryMode: "delivery",
      status: "open",
      pitchCount: 2,
    },
    {
      buyerId: jordan._id,
      title: "Nike Dunk Low Retro Panda — Men's US 10",
      description:
        "Looking for authentic deadstock pair with original box. Ready to lock immediately if you can drop off today.",
      category: "Fashion & Sneakers",
      budgetMin: 110,
      budgetMax: 145,
      condition: "new",
      urgency: "today",
      location: "Midtown West",
      deliveryMode: "either",
      status: "open",
      pitchCount: 1,
    },
    {
      buyerId: alex._id,
      title: "100W GaN USB-C Charger + 2m Braided Cable",
      description:
        "Left my MacBook charger at home. Any reputable brand (Anker, UGREEN, Apple) with at least 2 USB-C ports works!",
      category: "Electronics",
      budgetMin: 35,
      budgetMax: 65,
      condition: "any",
      urgency: "asap",
      location: "Downtown Metro",
      deliveryMode: "delivery",
      status: "open",
      pitchCount: 0,
    },
    {
      buyerId: jordan._id,
      title: "Nespresso Vertuo Pop Espresso Machine + Starter Pods",
      description:
        "Prefer matte black or pacific blue, brand new or gently used with milk frother if available.",
      category: "Home & Living",
      budgetMin: 90,
      budgetMax: 135,
      condition: "like-new",
      urgency: "this-week",
      location: "Midtown West",
      deliveryMode: "delivery",
      status: "open",
      pitchCount: 1,
    },
  ]);

  await Pitch.create([
    {
      requestId: headphonesReq._id,
      sellerId: maya._id,
      price: 309,
      etaMinutes: 20,
      condition: "new",
      deliveryMode: "delivery",
      message:
        "Factory-sealed Midnight Black WH-1000XM5 in stock right now! Includes 1-year warranty receipt and courier drop-off in 20 mins.",
      status: "pending",
    },
    {
      requestId: headphonesReq._id,
      sellerId: quickmart._id,
      price: 295,
      etaMinutes: 35,
      condition: "new",
      deliveryMode: "delivery",
      message:
        "Can beat $300 — brand new sealed box ready for dispatch from Eastside Hub. Free express delivery included.",
      status: "pending",
    },
    {
      requestId: sneakersReq._id,
      sellerId: solevault._id,
      price: 132,
      etaMinutes: 30,
      condition: "new",
      deliveryMode: "delivery",
      message:
        "Verified deadstock Men's US 10 with original box + LegitApp tag. Rider can leave immediately once accepted.",
      status: "pending",
    },
    {
      requestId: espressoReq._id,
      sellerId: maya._id,
      price: 118,
      etaMinutes: 40,
      condition: "new",
      deliveryMode: "delivery",
      message:
        "Brand new Matte Black Vertuo Pop with 12-capsule tasting pack included. Ready to ship via courier.",
      status: "pending",
    },
  ]);

  console.log("[Seed] Seeded 5 demo accounts, 4 live buy requests, and 4 competing pitches.");
}
