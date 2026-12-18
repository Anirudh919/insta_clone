const Profile = require('../models/Profile');
const Reel = require('../models/Reel');

const ensureProfile = async () => {
  let profile = await Profile.findOne({ profileId: 'default_profile' });
  if (!profile) {
    profile = await Profile.create({
      profileId: 'default_profile',
      username: 'duo_brothers_65',
      displayName: 'Duo Brothers',
      avatar: '/assets/avatar.jpg',
      bio: ''
    });
  }
  return profile;
};

// @desc    Get active user profile
// @route   GET /api/profile
exports.getProfile = async (req, res, next) => {
  try {
    const profile = await ensureProfile();
    res.status(200).json({
      success: true,
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile image, username, displayName, bio (and optionally sync posts)
// @route   PUT /api/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const profile = await ensureProfile();
    const prevUsername = profile.username;
    const { username, displayName, avatar, bio, syncPosts } = req.body;

    if (username !== undefined && String(username).trim()) {
      profile.username = String(username).trim();
    }
    if (displayName !== undefined) {
      profile.displayName = String(displayName).trim();
    }
    if (avatar !== undefined && String(avatar).trim()) {
      profile.avatar = String(avatar).trim();
    }
    if (bio !== undefined) {
      profile.bio = String(bio);
    }

    await profile.save();

    // Optionally sync avatar and username across posts belonging to this account (or all if requested)
    if (syncPosts) {
      const updateFields = {
        userAvatar: profile.avatar,
        username: profile.username
      };
      await Reel.updateMany(
        { $or: [{ username: prevUsername }, { reelId: 'reel_001' }] },
        { $set: updateFields }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated in MongoDB',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};
