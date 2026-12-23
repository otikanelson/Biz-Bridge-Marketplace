// Entry point. Locally it listens on PORT; on Vercel the exported app is used as the handler.
import "dotenv/config";
import { createApp } from "./src/app.js";

const app = createApp();

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () =>
    console.log(`[OK] bizzbridge API listening on http://localhost:${port}`),
  );
}

export default app;
