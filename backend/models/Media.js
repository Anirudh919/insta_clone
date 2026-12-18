const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    mediaId: {
      type: String,
      required: true,
      unique: true
    },
    filename: {
      type: String,
      default: 'upload.jpg'
    },
    mimeType: {
      type: String,
      default: 'image/jpeg'
    },
    sizeBytes: {
      type: Number,
      default: 0
    },
    imageData: {
      type: String,
      required: true
    },
    source: {
      type: String,
      default: 'local-upload'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Media', mediaSchema);
