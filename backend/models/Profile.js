const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    profileId: {
      type: String,
      required: true,
      unique: true,
      default: 'default_profile'
    },
    username: {
      type: String,
      required: true,
      default: 'duo_brothers_65'
    },
    displayName: {
      type: String,
      default: 'Duo Brothers'
    },
    avatar: {
      type: String,
      default: '/assets/avatar.jpg'
    },
    bio: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Profile', profileSchema);
