const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['newsletter', 'contact'], default: 'newsletter' },
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    body: { type: String, default: '' },
    handled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);
