import express from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// 📊 Admin uchun savdo hisoboti (GET /api/reports/sales)
router.get('/sales', protect, async (req, res) => {
  try {
    // 🔒 Xavfsizlik chegarasi: Faqat admin kira oladi
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Ruxsat berilmagan! Bu sahifa faqat adminlar uchun.' });
    }

    const tenantId = req.user.tenantId;
    const { from, to } = req.query;

    // Sana filtri
    const matchFilter = { tenantId, status: 'paid' };
    if (from || to) {
      matchFilter.createdAt = {};
      if (from) matchFilter.createdAt.$gte = new Date(from);
      if (to) matchFilter.createdAt.$lte = new Date(to);
    }

    // 📈 Kuchli MongoDB Aggregation Pipeline orqali hisobot tayyorlash
    const revenueResult = await Order.aggregate([
      { $match: matchFilter },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.productId',
          foreignField: '_id',
          as: 'productInfo'
        }
      },
      { $unwind: '$productInfo' },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          totalCost: { $sum: { $multiply: ['$productInfo.costPrice', '$items.quantity'] } }
        }
      },
      {
        $project: {
          _id: 0,
          totalRevenue: 1,
          totalMargin: { $subtract: ['$totalRevenue', '$totalCost'] }
        }
      }
    ]);

    // Top sotilgan mahsulotlar
    const topProducts = await Order.aggregate([
      { $match: matchFilter },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.productId',
          foreignField: '_id',
          as: 'productInfo'
        }
      },
      { $unwind: '$productInfo' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$productInfo.name' },
          totalQty: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { totalQty: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          name: 1,
          totalQty: 1,
          revenue: 1
        }
      }
    ]);

    const summary = revenueResult[0] || { totalRevenue: 0, totalMargin: 0 };

    res.json({
      totalRevenue: summary.totalRevenue,
      totalMargin: summary.totalMargin,
      topProducts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;