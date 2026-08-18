import { defineApp } from "convex/server";
import trashBin from "./components/trashBin/convex.config";

const app = defineApp();
app.use(trashBin);

export default app;
