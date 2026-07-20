// api/health.js
// Visit https://<your-vercel-domain>/api/health in a browser to confirm
// the deployment is live before pasting the webhook URL into KwikEngage.

export default function handler(req, res) {
  return res.status(200).json({ status: 'ok', message: 'Webhook server is live' });
}
