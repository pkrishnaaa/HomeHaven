const User = require("../models/userModel.js");
const bcrypt = require("bcrypt");
const sendTemplateMail = require("../utils/mailUtil.js");
const { sendToken } = require("../utils/jwt.js");
const jwt = require("jsonwebtoken");
const crypto = require("crypto"); // ← ADD THIS
const nodemailer = require("nodemailer"); // ← ADD THIS
const secret = process.env.JWT_SECRET;

// ─── Nodemailer transporter ───────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: process.env.MAIL_EMAIL,
    pass: process.env.MAIL_PASSWORD,
  },
});

const register = async (req, res) => {
  try {
    console.log("BODY:", req.body);

    const userData = req.body || {};

    if (!userData.email || !userData.password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const existingUser = await User.findOne({ email: userData.email });

    if (existingUser) {
      return res.status(400).json({
        message: "User email already exists, please login",
      });
    }

    if (!userData.password) {
      return res.status(400).json({
        message: "Password is required",
      });
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);
    userData.password = hashedPassword;

    const createdUser = await User.create(userData);

    sendToken(createdUser, res);

    createdUser.password = undefined;

    try {
      await sendTemplateMail(
        userData.email,
        "Welcome to our app",
        "Welcome.html",
        {
          name: createdUser.name,
        }
      );
    } catch (mailError) {
      console.log("MAIL ERROR:", mailError.message);
    }

    res.status(201).json({
      message: "User created successfully",
      data: createdUser,
    });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email: email });

    if (!user) {
      return res.status(400).json({
        message: "User not found, please sign up",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    user.password = undefined;

    sendToken(user, res);

    res.status(200).json({
      message: "User logged in successfully",
      data: user,
    });
  } catch (error) {
    console.log("ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};

const logout = async (req, res) => {
  try {
    res.clearCookie("token");

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({
      message: error.message,
    });
  }
};

const me = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({
      message: error.message,
    });
  }
};

// ─── FORGOT PASSWORD ─────────────────────────────────────────────────────────
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });

    // Always respond with success — don't reveal if email exists
    if (!user) {
      return res.status(200).json({
        message: "Reset link sent! Check your email.",
      });
    }

    // 1. Generate a secure random token
    const token = crypto.randomBytes(32).toString("hex");

    // 2. Hash it before saving to DB (raw token goes in the email link)
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // 3. Save hashed token + 15 min expiry on user document
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save();

    // 4. Build reset URL with raw token
    const resetURL = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    // 5. Send email
    await transporter.sendMail({
      from: `"Support" <${process.env.MAIL_EMAIL}>`,
      to: user.email,
      subject: "Password Reset Request",
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
          <h2 style="color:#2d3a1e">Reset your password</h2>
          <p>Hi ${user.name || "there"},</p>
          <p>We received a request to reset your password. This link expires in <strong>15 minutes</strong>.</p>
          <a href="${resetURL}"
            style="display:inline-block;margin:16px 0;padding:12px 24px;background:#6b8c3e;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
            Reset Password
          </a>
          <p style="color:#888;font-size:12px">If you didn't request this, you can safely ignore this email.</p>
          <p style="color:#888;font-size:12px">Or copy this link:<br/>${resetURL}</p>
        </div>
      `,
    });

    res.status(200).json({ message: "Reset link sent! Check your email." });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// ─── RESET PASSWORD ──────────────────────────────────────────────────────────
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: "Token and new password are required." });
    }

    // 1. Hash the URL token to compare with the stored hash
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // 2. Find user with matching token that hasn't expired
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or has expired." });
    }

    // 3. Hash new password and save
    user.password = await bcrypt.hash(password, 10);

    // 4. Clear the reset token fields
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    res.status(200).json({ message: "Password reset successful! You can now log in." });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// READ ALL USERS
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// UPDATE USER (admin)
const updateUser = async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: "after" }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// DELETE USER (admin)
const deleteUser = async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// UPDATE OWN PROFILE (logged-in user)
const updateMyProfile = async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password;
    delete updates.role;

    if (req.file?.path) {
      updates.photo = req.file.path;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { returnDocument: "after" }
    ).select("-password");

    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// ADD CARD (guest)
const addCard = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { type, last4, expiry } = req.body;
    const isDefault = user.savedCards.length === 0;
    user.savedCards.push({ type, last4, expiry, isDefault });
    await user.save();
    res.status(200).json({ success: true, data: user.savedCards });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// DELETE CARD (guest)
const deleteCard = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.savedCards = user.savedCards.filter(
      (c) => c._id.toString() !== req.params.cardId
    );
    await user.save();
    res.status(200).json({ success: true, data: user.savedCards });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// UPDATE BANK DETAILS (host)
const updateBankDetails = async (req, res) => {
  try {
    const { accountHolder, accountNo, ifsc, bank, payoutSchedule } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        bankDetails: { accountHolder, accountNo, ifsc, bank },
        payoutSchedule,
      },
      { returnDocument: "after" }
    ).select("-password");

    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  register,
  login,
  logout,
  me,
  forgotPassword,   // ← NEW
  resetPassword,    // ← NEW
  getAllUsers,
  updateUser,
  deleteUser,
  updateMyProfile,
  addCard,
  deleteCard,
  updateBankDetails,
};
