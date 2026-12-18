const mongoose = require('mongoose');

/**
 * Single-document site settings, edited from the admin dashboard.
 * key is always 'site' so the panel can upsert one row.
 */
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    brandName: { type: String, default: 'NOORAY' },
    brandNameAr: { type: String, default: 'نوراي' },
    tagline: { type: String, default: '' },
    phone: { type: String, default: '' },
    phoneHref: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    hours: { type: String, default: '' },
    instagram: { type: String, default: '' },
    telegram: { type: String, default: '' },
    whatsapp: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
