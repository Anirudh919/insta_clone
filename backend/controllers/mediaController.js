const Media = require('../models/Media');

// @desc    Upload an image as a Base64 / data-URI string to MongoDB
// @route   POST /api/media/upload
exports.uploadImageString = async (req, res, next) => {
  try {
    const { imageData, filename, mimeType, source } = req.body;

    if (!imageData || typeof imageData !== 'string' || !imageData.trim()) {
      return res.status(400).json({
        success: false,
        message: 'imageData (Base64 string) is required'
      });
    }

    const trimmed = imageData.trim();
    const resolvedMime = mimeType || (trimmed.startsWith('data:')
      ? trimmed.slice(5, trimmed.indexOf(';')) || 'image/jpeg'
      : 'image/jpeg');

    const normalizedData = trimmed.startsWith('data:')
      ? trimmed
      : `data:${resolvedMime};base64,${trimmed}`;

    if (!normalizedData.startsWith('data:image/')) {
      return res.status(400).json({
        success: false,
        message: 'Only image data URLs or Base64 image strings are supported'
      });
    }

    const mediaId = `media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const sizeBytes = Buffer.byteLength(normalizedData, 'utf8');

    const media = await Media.create({
      mediaId,
      filename: (filename || 'post_image.jpg').trim(),
      mimeType: resolvedMime,
      sizeBytes,
      imageData: normalizedData,
      source: source || 'local-upload'
    });

    res.status(201).json({
      success: true,
      message: 'Image string uploaded and stored in MongoDB',
      data: media
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all uploaded image strings from MongoDB
// @route   GET /api/media
exports.getAllMedia = async (req, res, next) => {
  try {
    const items = await Media.find().sort({ createdAt: -1 }).limit(30);
    res.status(200).json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single uploaded image string by mediaId or _id
// @route   GET /api/media/:id
exports.getMediaById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await Media.findOne({
      $or: [{ mediaId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])]
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Media not found'
      });
    }

    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an uploaded image filename or imageData in MongoDB
// @route   PUT /api/media/:id
exports.updateMedia = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { filename, imageData, mimeType } = req.body;

    const item = await Media.findOne({
      $or: [{ mediaId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])]
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Media not found'
      });
    }

    if (filename !== undefined && String(filename).trim()) {
      item.filename = String(filename).trim();
    }

    if (imageData && typeof imageData === 'string' && imageData.trim()) {
      const trimmed = imageData.trim();
      const resolvedMime = mimeType || (trimmed.startsWith('data:')
        ? trimmed.slice(5, trimmed.indexOf(';')) || item.mimeType
        : item.mimeType);
      const normalizedData = trimmed.startsWith('data:')
        ? trimmed
        : `data:${resolvedMime};base64,${trimmed}`;
      item.imageData = normalizedData;
      item.mimeType = resolvedMime;
      item.sizeBytes = Buffer.byteLength(normalizedData, 'utf8');
    }

    await item.save();

    res.status(200).json({
      success: true,
      message: 'Media updated in MongoDB',
      data: item
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an uploaded image string from MongoDB
// @route   DELETE /api/media/:id
exports.deleteMedia = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await Media.findOneAndDelete({
      $or: [{ mediaId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])]
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Media not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Media deleted from MongoDB',
      data: { mediaId: deleted.mediaId }
    });
  } catch (error) {
    next(error);
  }
};
