
import "dotenv/config";

import dns from "node:dns";
import mongoose from "mongoose";
import app from "./app.js";

// Temporary DNS workaround for local development
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`M-Tube server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);

    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.error(
          address,
          server.error?.message || server.type
        );
      }
    }

    process.exit(1);
  }
};

startServer();
