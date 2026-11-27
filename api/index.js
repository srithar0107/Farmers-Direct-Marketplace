const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

// Load .env if present (in development or local testing)
const envPath = fs.existsSync(path.resolve(__dirname, "../backend/.env"))
  ? path.resolve(__dirname, "../backend/.env")
  : path.resolve(__dirname, "../.env");
dotenv.config({ path: envPath });

// Import the configured Express app
const app = require("../backend/index");

module.exports = app;
