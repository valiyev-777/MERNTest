import express from "express";
import crypto from "crypto";
import Order from "../models/Order.js";

const router = express.Router();
//post api/webhook/payment

router.post('/', express.raw({type: 'application/json'}), async (req, res) => {
    const signature = req.headers['x-signature']; // to'lov tizimi yuborgan imzo
    const secret = process.env.WEBHOOKSECRET ||'super_secret_key';

    // req.body raw middleware tufayli Buffer bo'ladi, uni stringga aylantiramiz
    const rawBody = typeof req.body === 'string' ? req.body : req.body.toString('utf8');

    //1 HMAC imzosini tekshirish
    const hmac = crypto.createHmac('sha256', secret);
    const calculatedSignature = hmac.update(rawBody).digest('hex');

    if (signature !== calculatedSignature) {
        return res.status(400).json({message: "soxta so'rov imzo no'tog'ri"});
    }

    try {
        const parsedBody = JSON.parse(rawBody);
        const {orderId, status, eventid} = parsedBody;

        //buyurtmani topish
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({message: "buyurtma topilmadi"});
        }

        // qayta qayta so'rovdan himoya
        if (order.status === 'paid') {
            return res.status(200).json({message: "bu buyurtma allaqachon to'langan"});
        }

        //
        if (status === "completed") {
            order.status = 'paid';
        } else {
            order.status = "failed";
        }

        await order.save();
        res.status(200).json({received: true});
    } catch (error) {
        res.status(500).json({message: error.message});
    }
});

export default router;