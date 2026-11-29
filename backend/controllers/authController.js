const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { supabase } = require("../config/storage");

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
};

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Validate name
        if (name.trim().length < 2 || name.trim().length > 50) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 50 characters"
            });
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email format"
            });
        }

        // Validate password
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        // Check existing user
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create student account
        const user = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            passwordHash,
            role: "student"
        });

        // Generate token
        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            token,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        console.error("Registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
};


// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Check account status
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Generate JWT
        const token = generateToken(user._id);

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
};


// GET LOGGED-IN USER
const getMe = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            data: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
                bio: req.user.bio,
                profileImage: req.user.profileImage
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch user details"
        });
    }
};



const updateProfile = async (req, res) => {
    try {
        const { name, bio, profileImage } = req.body;
        const oldProfileImage = req.user.profileImage;
        const updates = {};

        if (name !== undefined) {
            if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 50) {
                return res.status(400).json({
                    success: false,
                    message: "Name must contain 2 to 50 characters"
                });
            }

            updates.name = name.trim();
        }

        if (bio !== undefined) {
            if (typeof bio !== "string" || bio.length > 500) {
                return res.status(400).json({
                    success: false,
                    message: "Bio must not exceed 500 characters"
                });
            }

            updates.bio = bio.trim();
        }

        if (profileImage !== undefined) {
            if (typeof profileImage !== "string" || profileImage.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid profile image URL"
                });
            }

            updates.profileImage = profileImage.trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No profile changes provided"
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { new: true, runValidators: true }
        ).select("-passwordHash");
        
        // Delete previous profile image after successful update
        if (
            profileImage !== undefined &&
            oldProfileImage &&
            oldProfileImage !== profileImage.trim()
        ) {
            try {
                const oldUrl = new URL(oldProfileImage);
                const storageUrl = new URL(process.env.SUPABASE_URL);

                const bucketPrefix = "/storage/v1/object/public/profiles/";

                if (
                    oldUrl.origin === storageUrl.origin &&
                    oldUrl.pathname.startsWith(bucketPrefix)
                ) {
                    const oldKey = decodeURIComponent(
                        oldUrl.pathname.slice(bucketPrefix.length)
                    );

                    const userFolder = `profiles/${req.user._id}/`;

                    if (oldKey.startsWith(userFolder)) {
                        const { error } = await supabase.storage
                            .from("profiles")
                            .remove([oldKey]);

                        if (error) {
                            console.error("Old profile image deletion error:", error.message);
                        }
                    }
                }
            } catch (deleteError) {
                console.error("Old profile image cleanup error:", deleteError.message);
            }
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                bio: user.bio,
                profileImage: user.profileImage
            }
        });

    } catch (error) {
        console.error("Profile update error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};



module.exports = {
    registerUser,
    loginUser,
    getMe,
    updateProfile
};