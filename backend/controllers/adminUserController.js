const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");

// GET ALL USERS
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      total: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch users",
    });
  }
};

// UPDATE USER ACCOUNT STATUS
const updateUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Valid account status is required",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be deactivated here",
      });
    }

    user.isActive = isActive;

    await user.save();

    res.status(200).json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully`,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user status error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update user status",
    });
  }
};

// UPDATE USER ROLE
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!["student", "instructor"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin roles cannot be changed here",
      });
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user role error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update user role",
    });
  }
};

// GET ALL INSTRUCTORS WITH STATISTICS
const getAllInstructors = async (req, res) => {
  try {
    const instructors = await User.find({ role: "instructor" })
      .select("-passwordHash")
      .sort({ createdAt: -1 });

    const instructorIds = instructors.map((instructor) => instructor._id);

    const courseStats = await Course.aggregate([
      {
        $match: {
          instructor: { $in: instructorIds },
        },
      },
      {
        $group: {
          _id: "$instructor",
          totalCourses: { $sum: 1 },
          publishedCourses: {
            $sum: {
              $cond: [{ $eq: ["$status", "published"] }, 1, 0],
            },
          },
        },
      },
    ]);

    const enrollmentStats = await Enrollment.aggregate([
      {
        $lookup: {
          from: "courses",
          localField: "course",
          foreignField: "_id",
          as: "courseData",
        },
      },
      { $unwind: "$courseData" },
      {
        $match: {
          "courseData.instructor": { $in: instructorIds },
          status: { $in: ["active", "completed"] },
        },
      },
      {
        $group: {
          _id: "$courseData.instructor",
          students: { $addToSet: "$student" },
        },
      },
      {
        $project: {
          totalStudents: { $size: "$students" },
        },
      },
    ]);

    const courseMap = new Map(
      courseStats.map((item) => [item._id.toString(), item])
    );

    const enrollmentMap = new Map(
      enrollmentStats.map((item) => [item._id.toString(), item])
    );

    const data = instructors.map((instructor) => {
      const id = instructor._id.toString();

      return {
        ...instructor.toObject(),
        totalCourses: courseMap.get(id)?.totalCourses || 0,
        publishedCourses: courseMap.get(id)?.publishedCourses || 0,
        totalStudents: enrollmentMap.get(id)?.totalStudents || 0,
      };
    });

    res.status(200).json({
      success: true,
      total: data.length,
      data,
    });
  } catch (error) {
    console.error("Get instructors error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch instructors",
    });
  }
};

module.exports = {
  getAllUsers,
  updateUserStatus,
  updateUserRole,
  getAllInstructors,
};
