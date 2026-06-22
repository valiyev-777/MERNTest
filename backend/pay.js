// pay.js
import crypto from 'crypto';

const ORDER_ID = "6a394b747ae04c99233ee06f";
const SECRET = process.env.WEBHOOKSECRET || 'super_secret_key';

const payload = {
    orderId: ORDER_ID,
    status: "completed",
    eventid: "evt_" + Date.now()
};

const rawBody = JSON.stringify(payload);
const signature = crypto.createHmac('sha256', SECRET).update(rawBody).digest('hex');

fetch('http://localhost:5000/api/webhooks', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'x-signature': signature
    },
    body: rawBody
})
    .then(res => res.json())
    .then(console.log)
    .catch(console.error);
