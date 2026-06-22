import express from 'express';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

//  Mahsulotlarni qidirish va olish (GET /api/products)
router.get('/', protect, async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const tenantId = req.user.tenantId;


    const query = { tenantId };


    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { barcode: search }
      ];
    }


    // xafsizlik kassirga tannarxini ko'rishga kim qo'yipti
    let projection = {};
    if (req.user.role === 'cashier') {
      projection = { costPrice: 0 }; 
    }

    // paginatsiya 
    const products = await Product.find(query, projection)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(query);

    res.json({
      products,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;