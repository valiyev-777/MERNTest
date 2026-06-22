import express from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js'

const router = express.Router();

// yangi buyurtma yaratish
router.post('/', protect, async (req, res) => {
    try {
        const { items } = req.body; // xaridorda product id va nechta ligi keladi
        const tenantId = req.user.tenantId;

        let totalAmount = 0;
        const orderItems = [];

        // mahsulotni bir birini tekshirib omborda keyin ayramiz
        for (const item of items) {
            const product = await Product.findOneAndUpdate(
                {
                    _id: item.productId,
                    tenantId,
                    stock: { $gte: item.quantity } // omborda bor yoki teng bo'lishi shart bo'lgan code
                },
                {
                    $inc: { stock: -item.quantity } // ayrish uchun
                },
                { returnDocument: 'after' } // yangi malumot qaytarish
            );

            if (!product) {
                // Agar tranzaksiyasiz bo'lsa va zaxira yetmasa, avval olingan mahsulotlarni zaxiraga qaytarishimiz kerak (Rollback o'rniga)
                for (const rolledBackItem of orderItems) {
                    await Product.findByIdAndUpdate(rolledBackItem.productId, {
                        $inc: { stock: rolledBackItem.quantity }
                    });
                }
                throw new Error(`mahsulot yetarli emas yoki topilmadi ${item.productId}`);
            }

            // narxni kilentdan emas bazadan olish
            const lineTotal = product.price * item.quantity;
            totalAmount += lineTotal;

            orderItems.push({
                productId: product._id,
                quantity: item.quantity,
                price: product.price // server tomondan narx
            });
        }

        // topshiriq shartiga ko'ra default 'pending_payment' bo'lishi kerak
        const newOrder = new Order({
            tenantId,
            items: orderItems,
            totalAmount,
            status: 'pending_payment'
        });

        await newOrder.save();

        res.status(201).json(newOrder);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// chek ko'riush
router.get('/:id', protect, async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const productSelection = req.user.role == 'cashier' ? '-costPrice' : '';

        const order = await Order.findOne({ _id: req.params.id, tenantId })
            .populate({
                path: 'items.productId',
                select: productSelection
            });

        if (!order) {
            return res.status(404).json({ message: 'buyurtma topilmadi.' })
        }

        // faqat to'langan buyurtmalar chek sifatida ko'rinadi

        if (order.status !== 'paid') {
            return res.status(400).json({ message: "ushbu buyurtma uchun to'lov bajarilmaghan" })
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

export default router;
