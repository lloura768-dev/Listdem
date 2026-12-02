import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 4000,
  MONGODB_URI: process.env.MONGODB_URI?.trim() || "",
  JWT_SECRET: process.env.JWT_SECRET?.trim() || "listdem-dev-secret-change-in-production",
  CLIENT_URL: process.env.CLIENT_URL?.trim() || "http://localhost:3000",
};
