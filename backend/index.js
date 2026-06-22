import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';
import productRoutes from './routes/product.js'
import authRoutes from "./routes/auth.js"
import orderRoutes from './routes/order.js'
import webhookRoutes from "./routes/webhook.js"
import reportRoutes from "./routes/reports.js"

dotenv.config();
const app = express();

app.use(cors());
app.use('/api/webhooks', webhookRoutes);

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reports', reportRoutes);




// DB connection

const uri = process.env.MONGO_URL;
mongoose.connect(uri)
  .then(() => {
    console.log(" MongoDB ulandi");
  })
  .catch((err) => {
    console.log(" Mongo error:", err.message);
  });

app.get("/", (req, res) => {
    res.send("Bito Pos API tizimi yaxshi ishlamoqda...")
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`server is running on port ${PORT}`);
}); 