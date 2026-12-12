// backend/src/controllers/authController.js
import bcrypt from 'bcryptjs';
import User from '../models/user.js';
import { signToken } from '../utils/jwt.js';
import { issueCode, verifyCode, EmailVerificationError, ResendCooldownError } from '../services/emailVerification.js';

/**
 * Register User - Customer or Artisan
 * Never trust role from request body; the route specifies it
 */
export const registerUser = async (req, res) => {
  try {
    const {
      email,
      username,
      password,
      // Customer fields
      fullName,
      customerLga,
      // Artisan fields
      contactName,
      contactPhone,
      businessName,
      yearEstablished,
      staffStrength,
      isCAC,
      contactAddress,
      lga,
      websiteURL,
    } = req.body;

    // Determine role from route (passed via req.body by authRoutes)
    const role = req.body.role; // Set by authRoutes, never trust client

    // Validation
    if (!email || !username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email, username, and password are required',
      });
    }

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: existingUser.email === email ? 'Email already in use' : 'Username already taken',
      });
    }

    // Build user data
    const userData = {
      email,
      username,
      password, // Schema middleware will hash
      role,
    };

    // Add role-specific fields
    if (role === 'customer') {
      userData.fullName = fullName || username;
      userData.customerLocation = {
        city: 'Lagos',
        state: 'Lagos',
        lga: customerLga || null,
      };
    } else if (role === 'artisan') {
      userData.contactName = contactName;
      userData.phoneNumber = contactPhone;
      userData.businessName = businessName;
      userData.location = {
        address: contactAddress || null,
        city: 'Lagos',
        state: 'Lagos',
        lga: lga || null,
      };
      userData.business = {
        yearEstablished: yearEstablished ? parseInt(yearEstablished) : null,
        staffStrength: staffStrength ? parseInt(staffStrength) : null,
        isCACRegistered: isCAC === 'Yes',
        websiteURL: websiteURL || null,
      };
    }

    // Add profile image if provided
    if (req.file) {
      userData.profileImage = req.file.path;
    }

    // Create user
    const user = new User(userData);
    await user.save();

    // Try to issue verification code
    let codeIssued = true;
    let mailerError = null;
    try {
      await issueCode(user);
    } catch (error) {
      // Log the error but don't block registration
      console.error('[AUTH] Failed to issue verification code:', error.message);
      codeIssued = false;
      mailerError = error.message;
    }

    // Generate token
    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      issued: codeIssued,
      mailerError: mailerError ? mailerError : undefined,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: false,
        ...(role === 'customer' && {
          fullName: user.fullName,
          customerLocation: user.customerLocation,
        }),
        ...(role === 'artisan' && {
          contactName: user.contactName,
          businessName: user.businessName,
          location: user.location,
        }),
      },
    });
  } catch (error) {
    console.error('[AUTH] Registration error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Login User - Customer or Artisan
 */
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Find user and include password field
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Reject demo account password login (Spec 4)
    if (user.isDemo) {
      return res.status(403).json({
        code: 'DEMO_ACCOUNT',
        message: 'Use "Try as a customer" to open the demo account.',
      });
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Generate token
    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: !!user.emailVerifiedAt,
        isDemo: user.isDemo,
        ...(user.role === 'customer' && {
          fullName: user.fullName,
          customerLocation: user.customerLocation,
        }),
        ...(user.role === 'artisan' && {
          contactName: user.contactName,
          businessName: user.businessName,
          location: user.location,
        }),
      },
    });
  } catch (error) {
    console.error('[AUTH] Login error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Get Current User
 */
export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
        isActive: user.isActive,
        isEmailVerified: !!user.emailVerifiedAt,
        createdAt: user.createdAt,
        ...(user.role === 'customer' && {
          fullName: user.fullName,
          customerLocation: user.customerLocation,
        }),
        ...(user.role === 'artisan' && {
          contactName: user.contactName,
          businessName: user.businessName,
          phoneNumber: user.phoneNumber,
          location: user.location,
          business: user.business,
        }),
      },
    });
  } catch (error) {
    console.error('[AUTH] Get current user error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to get user data',
    });
  }
};

/**
 * Verify Email - POST /api/auth/verify-email
 */
export const verifyEmailController = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        code: 'NO_CODE',
        message: 'Verification code is required',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Verify code
    try {
      const result = await verifyCode(user, code);
      res.json({
        success: true,
        message: 'Email verified successfully',
        user: {
          _id: result.user._id,
          email: result.user.email,
          isEmailVerified: true,
        },
      });
    } catch (error) {
      if (error instanceof EmailVerificationError) {
        return res.status(error.statusCode || 400).json({
          success: false,
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }
  } catch (error) {
    console.error('[AUTH] Verify email error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Verification failed',
    });
  }
};

/**
 * Resend Verification Code - POST /api/auth/resend-verification
 */
export const resendVerificationController = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    try {
      await issueCode(user);
      res.json({
        success: true,
        message: 'Verification code sent',
      });
    } catch (error) {
      if (error instanceof ResendCooldownError) {
        return res.status(429).json({
          success: false,
          code: error.code,
          message: error.message,
          retryAfterSeconds: error.retryAfterSeconds,
        });
      }
      throw error;
    }
  } catch (error) {
    console.error('[AUTH] Resend verification error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to resend verification code',
    });
  }
};

/**
 * Logout User
 */
export const logoutUser = async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Logout failed',
    });
  }
};

export default {
  registerUser,
  loginUser,
  getCurrentUser,
  verifyEmailController,
  resendVerificationController,
  logoutUser,
};
