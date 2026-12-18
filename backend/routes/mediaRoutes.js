const express = require('express');
const router = express.Router();
const {
  uploadImageString,
  getAllMedia,
  getMediaById,
  updateMedia,
  deleteMedia
} = require('../controllers/mediaController');

router.get('/', getAllMedia);
router.post('/upload', uploadImageString);
router.get('/:id', getMediaById);
router.put('/:id', updateMedia);
router.delete('/:id', deleteMedia);

module.exports = router;
