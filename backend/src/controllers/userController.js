// backend/src/controllers/userController.js
import User from '../models/user.js';
import Service from '../models/service.js';

// @desc    Get user profile by ID (public view; private fields only for the owner)
// @route   GET /api/users/:userId
export const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select('-password');
    if (!user || user.isActive === false) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isOwnProfile = !!req.user && req.user._id.toString() === userId;
    if (!isOwnProfile && user.role === 'artisan') {
      await User.updateOne({ _id: user._id }, { $inc: { 'analytics.profileViews': 1 } });
    }

    const profile = user.getPublicProfile();
    if (isOwnProfile) {
      Object.assign(profile, { email: user.email, phoneNumber: user.phoneNumber, settings: user.settings });
    }

    const services =
      user.role === 'artisan'
        ? await Service.find(isOwnProfile ? { artisan: userId } : { artisan: userId, isActive: true }).sort({ createdAt: -1 })
        : [];

    res.json({ success: true, user: profile, services, isOwnProfile, context: isOwnProfile ? 'own' : 'public' });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, message: 'User not found' });
    console.error('[USERS] Get profile error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to retrieve user profile' });
  }
};

// @desc    Get current user's own profile (private view)
// @route   GET /api/users/me/profile
// @access  Private
export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's services if they're an artisan (all services, including inactive)
    let services = [];
    if (user.role === 'artisan') {
      services = await Service.find({ artisan: user._id }).sort({ createdAt: -1 });
    }

    res.json({
      success: true,
      user,
      services,
      isOwnProfile: true,
      context: 'own'
    });

  } catch (error) {
    console.error('Get my profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve profile',
      error: error.message
    });
  }
};

// Fields each role may change through PUT /api/users/me/profile.
// Anything else (email, role, verification, featured, analytics, isActive...) is ignored.
const EDITABLE_FIELDS = {
  customer: ['fullName', 'customerLocation.lga', 'preferences.favoriteCategories'],
  artisan: [
    'contactName', 'businessName', 'businessDescription', 'phoneNumber', 'whatsappNumber',
    'location.address', 'location.lga',
    'business.yearEstablished', 'business.staffStrength', 'business.websiteURL',
    'business.socialMedia.instagram', 'business.socialMedia.facebook', 'business.socialMedia.twitter',
    'professional.specialties', 'professional.experience', 'professional.certifications',
    'settings.showPhoneNumber', 'settings.showWhatsApp', 'settings.showAddress',
  ],
};

const readPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

// @desc    Update user profile
// @route   PUT /api/users/me/profile
// @access  Private (not available to the demo account)
export const updateMyProfile = async (req, res) => {
  try {
    const allowed = EDITABLE_FIELDS[req.user.role] || [];
    const $set = {};
    for (const path of allowed) {
      // Accept both nested objects ({ location: { lga } }) and flat keys ({ 'location.lga': ... })
      const value = path in req.body ? req.body[path] : readPath(req.body, path);
      if (value !== undefined) $set[path] = value;
    }
    // Older forms send these flat names
    if (req.user.role === 'artisan') {
      if (req.body.websiteURL !== undefined) $set['business.websiteURL'] = req.body.websiteURL;
      if (req.body.lga !== undefined) $set['location.lga'] = req.body.lga;
      if (req.body.address !== undefined) $set['location.address'] = req.body.address;
    }

    if ($set['business.websiteURL'] && !/^https?:\/\/.+/.test($set['business.websiteURL'])) {
      return res.status(400).json({ success: false, message: 'Website URL must start with http:// or https://' });
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, { $set }, { new: true, runValidators: true }).select('-password');
    res.json({ success: true, message: 'Profile updated', user: updatedUser });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: errors[0], errors });
    }
    console.error('[USERS] Update profile error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

// @desc    Upload profile image
// @route   POST /api/users/me/profile/image
// @access  Private
export const uploadProfileImage = async (req, res) => {
  try {
        
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded'
      });
    }

    
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // ✅ FIX: Store the proper URL path format
    // Convert file path to proper URL format: /uploads/profiles/filename.jpg
    const relativePath = req.file.path.replace(/\\/g, '/'); // Convert Windows backslashes
    let imageUrl;
    
    if (relativePath.includes('uploads/')) {
      // Extract the uploads/... portion
      const uploadsIndex = relativePath.indexOf('uploads/');
      imageUrl = '/' + relativePath.substring(uploadsIndex);
    } else {
      // Fallback: construct path manually
      imageUrl = `/uploads/profiles/${req.file.filename}`;
    }

    
    // Update user's profile image
    user.profileImage = imageUrl;
    await user.save();

    
    res.json({
      success: true,
      message: 'Profile image uploaded successfully',
      imageUrl: imageUrl,
      profileImage: imageUrl // Send both for compatibility
    });

  } catch (error) {
    console.error('❌ Upload profile image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload profile image',
      error: error.message
    });
  }
};

// @desc    Get featured artisans (public)
// @route   GET /api/users/featured
// @access  Public
export const getFeaturedArtisans = async (req, res) => {
  try {
    const { limit = 4 } = req.query;
    
        
    // Use the static method from User model
    const featuredArtisans = await User.getFeaturedArtisans(parseInt(limit));
    
        
    res.json({
      success: true,
      count: featuredArtisans.length,
      artisans: featuredArtisans
    });
  } catch (error) {
    console.error('🌟 Get featured artisans error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve featured artisans',
      error: error.message
    });
  }
};

// ========== SAVED ADDRESSES MANAGEMENT ==========

// @desc    Get user's saved addresses
// @route   GET /api/users/me/addresses
// @access  Private
export const getSavedAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('savedAddresses');
    
    res.status(200).json({
      success: true,
      addresses: user.savedAddresses || []
    });
  } catch (error) {
    console.error('Get saved addresses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve saved addresses',
      error: error.message
    });
  }
};

// @desc    Add a new saved address
// @route   POST /api/users/me/addresses
// @access  Private
export const addSavedAddress = async (req, res) => {
  try {
    const { label, lga, locality, address, landmark, coordinates, isDefault } = req.body;

    // Validation
    if (!label || !lga) {
      return res.status(400).json({
        success: false,
        message: 'Label and LGA are required'
      });
    }

    const user = await User.findById(req.user._id);

    // Check limit
    if (user.savedAddresses && user.savedAddresses.length >= 5) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 5 saved addresses allowed. Please delete one first.'
      });
    }

    // If setting as default, unset other defaults
    if (isDefault) {
      user.savedAddresses.forEach(addr => {
        addr.isDefault = false;
      });
    }

    // Add new address
    user.savedAddresses.push({
      label,
      lga,
      locality,
      address,
      landmark,
      coordinates,
      isDefault: isDefault || false
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Address saved successfully',
      addresses: user.savedAddresses
    });
  } catch (error) {
    console.error('Add saved address error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save address',
      error: error.message
    });
  }
};

// @desc    Update a saved address
// @route   PUT /api/users/me/addresses/:addressId
// @access  Private
export const updateSavedAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const { label, lga, locality, address, landmark, coordinates, isDefault } = req.body;

    const user = await User.findById(req.user._id);
    const addressIndex = user.savedAddresses.findIndex(
      addr => addr._id.toString() === addressId
    );

    if (addressIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    // If setting as default, unset other defaults
    if (isDefault) {
      user.savedAddresses.forEach((addr, idx) => {
        if (idx !== addressIndex) {
          addr.isDefault = false;
        }
      });
    }

    // Update address
    if (label) user.savedAddresses[addressIndex].label = label;
    if (lga) user.savedAddresses[addressIndex].lga = lga;
    if (locality !== undefined) user.savedAddresses[addressIndex].locality = locality;
    if (address !== undefined) user.savedAddresses[addressIndex].address = address;
    if (landmark !== undefined) user.savedAddresses[addressIndex].landmark = landmark;
    if (coordinates !== undefined) user.savedAddresses[addressIndex].coordinates = coordinates;
    if (isDefault !== undefined) user.savedAddresses[addressIndex].isDefault = isDefault;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      addresses: user.savedAddresses
    });
  } catch (error) {
    console.error('Update saved address error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update address',
      error: error.message
    });
  }
};

// @desc    Delete a saved address
// @route   DELETE /api/users/me/addresses/:addressId
// @access  Private
export const deleteSavedAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    const user = await User.findById(req.user._id);
    const addressIndex = user.savedAddresses.findIndex(
      addr => addr._id.toString() === addressId
    );

    if (addressIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    user.savedAddresses.splice(addressIndex, 1);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully',
      addresses: user.savedAddresses
    });
  } catch (error) {
    console.error('Delete saved address error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete address',
      error: error.message
    });
  }
};
