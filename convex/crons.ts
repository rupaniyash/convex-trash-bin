import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval("purge expired trash", { seconds: 30 }, internal.trash.purgeExpired, {});

export default crons;
