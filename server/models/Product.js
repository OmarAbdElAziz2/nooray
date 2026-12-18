const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    tagline: { type: String, default: '' },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true },
    oldPrice: { type: Number, default: null },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    badge: { type: String, default: '' },
    colors: { type: [String], default: [] },
    lens: { type: String, default: 'UV400' },
    frame: { type: String, default: 'استات' },
    gender: { type: String, default: 'یونیسکس' },
    stock: { type: Number, default: 10 },
    bestseller: { type: Boolean, default: false },
    isNew: { type: Boolean, default: false },
    description: { type: String, default: '' },
    features: { type: [String], default: [] },
    images: { type: [String], default: [] },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', tagline: 'text' });

productSchema.virtual('discountPercent').get(function () {
  if (!this.oldPrice || this.oldPrice <= this.price) return 0;
  return Math.round(((this.oldPrice - this.price) / this.oldPrice) * 100);
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
