const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

// Load .env from backend folder or workspace root
const envPath = fs.existsSync(path.resolve(__dirname, ".env"))
  ? path.resolve(__dirname, ".env")
  : path.resolve(__dirname, "..", ".env");

require("dotenv").config({ path: envPath });

const app = express();

app.use(cors({
  origin: true,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));

app.use(express.json({ limit: "5mb" }));

// MongoDB connection logic supporting both standalone server and serverless environments
const MONGO_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  "mongodb+srv://sritharb_db_user:%40srithar2006@cluster0.wigtfu3.mongodb.net/farmers_direct_marketplace?retryWrites=true&w=majority";
const PORT = process.env.PORT || 5000;

async function connectDb() {
  if (mongoose.connection.readyState === 1) return;
  if (!MONGO_URI) {
    throw new Error("Neither MONGODB_URI nor MONGO_URI is defined in your environment.");
  }
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
}

// Request logger
app.use((req, res, next) => {
  console.log(`[API ${req.method}] ${req.url}`);
  next();
});

// Serverless DB connection middleware
app.use(async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDb();
    } catch (err) {
      console.error("MongoDB connection error:", err.message);
      return res.status(500).json({ message: "Database connection failed", error: err.message });
    }
  }
  next();
});

// Route handlers (dual-mounted under /api/* and /* for full compatibility with serverless rewrites)
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const userRoutes = require("./routes/userRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const marketPriceRoutes = require("./routes/marketPriceRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/market-prices", marketPriceRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/delivery", deliveryRoutes);

// Fallback mounts if /api prefix is stripped by serverless rewrites
app.use("/auth", authRoutes);
app.use("/products", productRoutes);
app.use("/users", userRoutes);
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);
app.use("/invoices", invoiceRoutes);
app.use("/market-prices", marketPriceRoutes);
app.use("/notifications", notificationRoutes);
app.use("/delivery", deliveryRoutes);

// Health check endpoint
app.get(["/api/health", "/health"], (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: "ok",
    message: "Farmers' Direct Marketplace API is running",
    database: isDbConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString()
  });
});

app.get(["/", "/api"], (req, res) => {
  res.json({
    message: "Farmers' Direct Marketplace API is running",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error"
  });
});

mongoose.connection.on("connected", () => {
  console.log("MongoDB connection established successfully.");
});

mongoose.connection.on("error", (err) => {
  console.error("MongoDB connection error:", err.message);
});

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB connection disconnected.");
});

async function startServer() {
  if (!MONGO_URI) {
    console.error("=================================================");
    console.error("❌ MongoDB Connection Error:");
    console.error("Neither MONGODB_URI nor MONGO_URI is defined in your .env file.");
    console.error("Please add MONGODB_URI=your_connection_string to backend/.env");
    console.error("=================================================");
    process.exit(1);
  }

  try {
    console.log("Connecting to MongoDB...");
    await connectDb();
    console.log("Connected to MongoDB successfully!");

    // Run idempotent seeds (checks if already seeded before inserting)
    const { seedAdmin } = require("./seedAdmin");
    const { seed50Products } = require("./seeds/seed50Products");
    const { seedMarketPrices } = require("./seeds/seedMarketPrices");
    await seedAdmin().catch((err) => console.error("Admin seed error:", err.message));
    await seed50Products().catch((err) => console.error("50 products seed error:", err.message));
    await seedMarketPrices().catch((err) => console.error("Market prices seed error:", err.message));

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Farmers Direct server running on http://0.0.0.0:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.connectDb = connectDb;