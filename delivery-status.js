// api/delivery-status.js
// Receives "Delivery Response Webhook" events from KwikEngage (sent/delivered/read)
// URL to paste in KwikEngage: https://<your-vercel-domain>/api/delivery-status
// Optional - only needed if you enable the Delivery Response Webhook.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const payload = req.body;

    console.log('Delivery status payload:', JSON.stringify(payload));

    // TODO: handle delivery/read status once schema is confirmed

    return res.status(200).json({ status: 'received' });
  } catch (err) {
    console.error('Error handling delivery status webhook:', err);
    return res.status(200).json({ status: 'received_with_error' });
  }
}
