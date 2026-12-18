const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    excerpt: { type: String, default: '' },
    body: { type: String, default: '' },
    image: { type: String, default: '' },
    author: { type: String, default: 'تیم نورای' },
    tag: { type: String, default: 'راهنما' },
    readMinutes: { type: Number, default: 4 },
    publishedAt: { type: Date, default: Date.now },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
