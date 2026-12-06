import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { kit } from "@prototato/runtime/vite";

export default defineConfig({
  plugins: [react(), kit()],
});
