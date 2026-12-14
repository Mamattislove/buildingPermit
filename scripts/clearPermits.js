// Deletes ALL permit applications and resets the yearly numbering.
// For clearing test data before going live: node scripts/clearPermits.js --yes
import * as dotenv from "dotenv";
import mongoose from "mongoose";
import BuildingPermit from "../models/BuildingPermit.js";
import Counter from "../models/Counter.js";

dotenv.config();

if (!process.argv.includes("--yes")) {
    console.log("This deletes every application. Re-run with --yes to confirm.");
    process.exit(0);
}

try {
    await mongoose.connect(process.env.MONGO_URL);
    const { deletedCount } = await BuildingPermit.deleteMany({});
    await Counter.deleteMany({});
    console.log(`Deleted ${deletedCount} application(s); numbering reset.`);
} catch (error) {
    console.log(error);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
