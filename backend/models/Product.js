import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  barcode: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  costPrice : {
    type: Number,
    required: true,
    min: 0
  },
  stock : {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  tenantId: {
    type: String,
    required: true,
    index: true
  }
},{timestamps: true});

// indexlar qo'shman qidurvni tezlashtirishga
productSchema.index({tenantId: 1, barcode: 1});
productSchema.index({tenantId: 1, name: 'text'});

// Frontend 'sku' maydonini kutadi, bazada 'barcode' sifatida saqlangan
productSchema.virtual('sku').get(function() {
  return this.barcode;
});
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

const Product = mongoose.model('Product', productSchema);
export default Product

