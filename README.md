# KwikEngage Webhook

Receives webhook events from KwikEngage:
- `api/incoming.js` — Incoming Message Webhook (customer WhatsApp messages)
- `api/delivery-status.js` — Delivery Response Webhook (sent/delivered/read status)
- `api/health.js` — health check to confirm deployment is live

## Deploy steps

### 1. Push this folder to GitHub
```bash
git init
git add .
git commit -m "Initial KwikEngage webhook endpoints"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Import into Vercel
1. Go to https://vercel.com/new
2. Select "Import Git Repository" and choose this repo
3. Framework preset: **Other** (no build step needed)
4. Before/after deploying, go to **Project Settings → Environment Variables** and add:
   - `ANTHROPIC_API_KEY` = your Claude API key (from console.anthropic.com)
5. Click **Deploy** (redeploy if you added the env var after first deploy)

Vercel will give you a live URL like:
```
https://<your-project-name>.vercel.app
```

### 3. Verify it's live
Visit:
```
https://<your-project-name>.vercel.app/api/health
```
You should see: `{"status":"ok","message":"Webhook server is live"}`

### 4. Register the webhook URL in KwikEngage
Go to `app.kwikengage.ai/integration/webhook`:

**Incoming Message Webhook:**
- Enable it
- Paste: `https://<your-project-name>.vercel.app/api/incoming`
- Select the relevant integration
- Click **Update Webhooks**

**Delivery Response Webhook (optional):**
- Paste: `https://<your-project-name>.vercel.app/api/delivery-status`

### 5. Test
Send a WhatsApp test message to your connected number, then check logs:
- Vercel dashboard → your project → **Logs** tab (or `vercel logs` via CLI)
- You should see the raw payload printed — use this to confirm the exact schema
  with the KwikEngage team before wiring in the Claude classification step.

## Claude classification — already wired in

`api/incoming.js` now calls the Claude API to classify each incoming message
into one of these categories (edit the `CATEGORIES` array in the file to change them):
- Order tracking
- Refund/Return
- Product question
- Complaint
- General inquiry
- Spam/Irrelevant

**Still to do:**
1. Confirm the real payload schema from your Vercel logs (send a test WhatsApp message)
2. Update the placeholder field names in `incoming.js`:
   ```js
   const messageText = payload.message?.text || payload.text || payload.body || payload.message || null;
   const customerId = payload.from || payload.customer?.id || payload.sender || null;
   ```
   Replace with the actual field names once known.
3. Add your `ANTHROPIC_API_KEY` in Vercel env vars (see deploy steps above)
4. Add DB storage logic where marked `// TODO: store { customerId, messageText, classification }`
5. Agent continues replying via the KwikEngage panel — no SendMessage API needed for this flow

## Notes
- Endpoint must return a 2xx response reliably — KwikEngage disables the webhook
  after 5 consecutive failed attempts.
- Avoid passing unnecessary customer-identifying data to Claude — only what's
  needed for classification.
