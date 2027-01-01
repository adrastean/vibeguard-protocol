# Express & Hono Security

Use explicit trusted origins, request limits, and provider signature verification. Verify dependencies and their installed versions before copying these examples.

## Express (Node.js)

Requires `express`, `helmet`, `cors`, `express-rate-limit`, and `stripe`. This example exports an app factory so webhook handling can use your own durable event store.

```js
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import Stripe from "stripe";

export function createApp({ stripeKey, webhookSecret, acceptEvent, allowedOrigin }) {
  if (!stripeKey || !webhookSecret || typeof acceptEvent !== "function" || !allowedOrigin) {
    throw new Error("Missing required security configuration");
  }

  const app = express();
  const stripe = new Stripe(stripeKey);

  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      callback(null, origin === allowedOrigin);
    },
  }));

  // Mount BEFORE express.json(): signatures require the original raw body.
  app.post("/webhooks/stripe", express.raw({ type: "application/json", limit: "1mb" }),
    async (req, res) => {
      let event;
      try {
        event = stripe.webhooks.constructEvent(
          req.body, req.get("stripe-signature") ?? "", webhookSecret, 300
        );
      } catch {
        return res.status(400).send("Invalid webhook");
      }

      try {
        await acceptEvent(event); // Durable, idempotent acceptance by event.id.
        return res.sendStatus(200);
      } catch {
        return res.sendStatus(500); // Allow the provider to retry.
      }
    });

  app.use("/api", rateLimit({ windowMs: 60_000, limit: 100 }));
  app.use(express.json({ limit: "100kb" }));
  return app;
}
```

## Hono (Node.js)

Requires `hono` and `stripe`. Inject a trusted, shared rate limiter rather than using a per-instance counter in production.

```ts
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import Stripe from "stripe";

type Options = {
  stripeKey: string;
  webhookSecret: string;
  allowedOrigin: string;
  allowRequest: (request: Request) => Promise<boolean>;
  acceptEvent: (event: Stripe.Event) => Promise<void>;
};

export function createApp(options: Options) {
  if (!options.stripeKey || !options.webhookSecret || !options.allowedOrigin ||
      typeof options.allowRequest !== "function" || typeof options.acceptEvent !== "function") {
    throw new Error("Missing required security configuration");
  }

  const app = new Hono();
  const stripe = new Stripe(options.stripeKey);

  app.use("*", secureHeaders());
  app.use("/api/*", cors({ origin: options.allowedOrigin }));
  app.use("/api/*", async (c, next) => {
    if (!await options.allowRequest(c.req.raw)) return c.text("Too many requests", 429);
    await next();
  });

  app.post("/webhooks/stripe", bodyLimit({ maxSize: 1_048_576 }), async (c) => {
    let event: Stripe.Event;
    try {
      const raw = Buffer.from(await c.req.arrayBuffer());
      event = stripe.webhooks.constructEvent(
        raw, c.req.header("stripe-signature") ?? "", options.webhookSecret, 300
      );
    } catch {
      return c.text("Invalid webhook", 400);
    }

    try {
      await options.acceptEvent(event);
      return c.text("OK", 200);
    } catch {
      return c.text("Retry later", 500);
    }
  });

  return app;
}
```

## Before Deploying

- Supply the actual trusted browser origin (including scheme and port). CORS is a browser policy, not authentication; authenticate and authorize protected routes independently.
- Set rate limits appropriate to each endpoint. Use trusted proxy configuration, a shared store for multiple instances, and authenticated user IDs or verified client identifiers. The Express in-memory default is for local/single-instance use.
- The Stripe example verifies the signed timestamp with a 300-second tolerance. Implement `acceptEvent` with a database uniqueness constraint on the provider/event ID and an atomic transaction or durable queue; acknowledge duplicates without repeating side effects. Do not acknowledge a new event before it is durably accepted.
- Keep signing secrets server-side and ensure the raw-body route runs before JSON parsing or other body transformations. Adapt to the actual provider's signature format.
- Verify HTTPS, CSP, and other [baseline headers](security-headers.md) on the deployment.
