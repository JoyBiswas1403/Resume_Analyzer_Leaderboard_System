# Clerk Authentication Setup

To enable authentication, you need to create a `.env.local` file in the `web/` directory with your Clerk API keys.

1. Go to [Clerk Dashboard](https://dashboard.clerk.com/).
2. Create a new application.
3. Copy the "Next.js" API keys.
4. Create `web/.env.local` and paste them:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

5. Restart the web server: `docker compose restart web`
