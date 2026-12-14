const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");

// CREATE COURSE
const createCourse = async (req, res) => {
    try {
        const {
            title,
            category,
            level,
            price,
            description,
            thumbnail
        } = req.body;

        // Validate required fields
        if (!title || !category || !level || price === undefined || !description) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided"
            });
        }

        // Create course
        const course = await Course.create({
            title,
            instructor: req.user._id,
            category,
            level,
            price,
            description,
            thumbnail: thumbnail || "",
            status: "draft"
        });

        res.status(201).json({
            success: true,
            message: "Course created successfully",
            data: course
        });

    } catch (error) {
        console.error("Create course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create course"
        });
    }
};

// GET INSTRUCTOR'S COURSES
const getMyCourses = async (req, res) => {
    try {
        const courses = await Course.find({
            instructor: req.user._id
        }).sort({ createdAt: -1 });

        const coursesWithEnrollments = await Promise.all(
            courses.map(async (course) => {
                const enrollmentCount = await Enrollment.countDocuments({
                    course: course._id
                });

                return {
                    ...course.toObject(),
                    enrollmentCount
                };
            })
        );

        res.status(200).json({
            success: true,
            total: courses.length,
            data: coursesWithEnrollments
        });

    } catch (error) {
        console.error("Get courses error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch your courses"
        });
    }
};

// UPDATE COURSE
const updateCourse = async (req, res) => {
    try {
        const {
            title,
            category,
            level,
            price,
            description,
            thumbnail
        } = req.body;

        const course = await Course.findOne({
            _id: req.params.id,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you are not authorized to update it"
            });
        }
        if (course.status === "archived") {
            return res.status(400).json({
                success: false,
                message: "Archived courses cannot be modified."
            });
        }

        // Published course price cannot be changed
        if (
            course.status === "published" &&
            price !== undefined &&
            Number(price) !== Number(course.price)
        ) {
            return res.status(400).json({
                success: false,
                message: "Course price cannot be changed after publication."
            });
        }

        // Published courses with enrolled students cannot be edited
        if (course.status === "published") {
            const enrollmentCount = await Enrollment.countDocuments({
                course: course._id,
                status: { $in: ["active", "completed"] }
            });

            if (enrollmentCount > 0) {
                return res.status(400).json({
                    success: false,
                    message: "This course cannot be edited because students are enrolled."
                });
            }
        }

        if (title !== undefined) course.title = title;
        if (category !== undefined) course.category = category;
        if (level !== undefined) course.level = level;

        // Keep the original price for published courses
        if (price !== undefined && course.status !== "published") {
            course.price = price;
        }

        if (description !== undefined) course.description = description;
        if (thumbnail !== undefined) course.thumbnail = thumbnail;

        await course.save();

        res.status(200).json({
            success: true,
            message: "Course updated successfully",
            data: course
        });

    } catch (error) {
        console.error("Update course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update course"
        });
    }
};

// DELETE COURSE
const deleteCourse = async (req, res) => {
    try {
        // Find course belonging to logged-in instructor
        const course = await Course.findOne({
            _id: req.params.id,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you are not authorized"
            });
        }

        const enrollmentCount = await Enrollment.countDocuments({
            course: course._id
        });
        
        if (enrollmentCount > 0) {
            return res.status(400).json({
                success: false,
                message: "This course has enrollment history and cannot be permanently deleted. Archive it instead."
            });
        }
        
        if (!["draft", "pending", "rejected", "published"].includes(course.status)) {
            return res.status(400).json({
                success: false,
                message: "This course cannot be deleted."
            });
        }

        await course.deleteOne();

        res.status(200).json({
            success: true,
            message: "Course deleted successfully"
        });

    } catch (error) {
        console.error("Delete course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete course"
        });
    }
};

// ARCHIVE COURSE
const archiveCourse = async (req, res) => {
    try {
        const course = await Course.findOne({
            _id: req.params.id,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you are not authorized."
            });
        }

        if (course.status !== "published") {
            return res.status(400).json({
                success: false,
                message: "Only published courses can be archived."
            });
        }

        const enrollmentCount = await Enrollment.countDocuments({
            course: course._id
        });

        if (enrollmentCount === 0) {
            return res.status(400).json({
                success: false,
                message: "Courses without enrollments can be deleted instead."
            });
        }

        course.status = "archived";
        await course.save();

        res.status(200).json({
            success: true,
            message: "Course archived successfully. Existing enrollment records are preserved.",
            data: course
        });

    } catch (error) {
        console.error("Archive course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to archive course."
        });
    }
};

// RESTORE ARCHIVED COURSE
const restoreCourse = async (req, res) => {
    try {
        const course = await Course.findOne({
            _id: req.params.id,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you are not authorized."
            });
        }

        if (course.status !== "archived") {
            return res.status(400).json({
                success: false,
                message: "Only archived courses can be restored."
            });
        }

        course.status = "published";
        await course.save();

        res.status(200).json({
            success: true,
            message: "Course restored successfully.",
            data: course
        });

    } catch (error) {
        console.error("Restore course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to restore course."
        });
    }
};
// SUBMIT COURSE FOR APPROVAL
const submitCourse = async (req, res) => {
    try {
        const course = await Course.findOne({
            _id: req.params.id,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        // Only draft or rejected courses can be submitted
        if (!["draft", "rejected"].includes(course.status)) {
            return res.status(400).json({
                success: false,
                message: "Course cannot be submitted in its current status"
            });
        }

        course.status = "pending";

        await course.save();

        res.status(200).json({
            success: true,
            message: "Course submitted for admin approval",
            data: course
        });

    } catch (error) {
        console.error("Submit course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to submit course"
        });
    }
};

// GET PENDING COURSES (ADMIN)
const getPendingCourses = async (req, res) => {
    try {
        const courses = await Course.find({
            status: "pending"
        })
        .populate("instructor", "name email")
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            total: courses.length,
            data: courses
        });

    } catch (error) {
        console.error("Get pending courses error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch pending courses"
        });
    }
};

// APPROVE COURSE (ADMIN)
const approveCourse = async (req, res) => {
    try {
        const course = await Course.findOne({
            _id: req.params.id,
            status: "pending"
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Pending course not found"
            });
        }

        course.status = "published";

        await course.save();

        res.status(200).json({
            success: true,
            message: "Course approved successfully",
            data: course
        });

    } catch (error) {
        console.error("Approve course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to approve course"
        });
    }
};

// REJECT COURSE (ADMIN)
const rejectCourse = async (req, res) => {
    try {
        const { rejectionReason } = req.body;

        if (
            typeof rejectionReason !== "string" ||
            !rejectionReason.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        }

        const course = await Course.findOne({
            _id: req.params.id,
            status: "pending"
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Pending course not found"
            });
        }

        course.status = "rejected";
        course.rejectionReason = rejectionReason.trim();

        await course.save();

        res.status(200).json({
            success: true,
            message: "Course rejected successfully",
            data: course
        });

    } catch (error) {
        console.error("Reject course error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to reject course"
        });
    }
};
// GET ALL PUBLISHED COURSES (PUBLIC)
const getPublishedCourses = async (req, res) => {
    try {
        const courses = await Course.find({
            status: "published"
        })
        .populate("instructor", "name")
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            total: courses.length,
            data: courses
        });

    } catch (error) {
        console.error("Get published courses error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch courses"
        });
    }
};

// GET SINGLE PUBLISHED COURSE (PUBLIC)
const getPublishedCourseById = async (req, res) => {
    try {
        const course = await Course.findOne({
            _id: req.params.id,
            status: "published"
        }).populate("instructor", "name");

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        res.status(200).json({
            success: true,
            data: course
        });

    } catch (error) {
        console.error("Get course details error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch course details"
        });
    }
};

// GET ALL COURSES (ADMIN)
const getAllAdminCourses = async (req, res) => {
    try {
        const courses = await Course.find()
            .populate("instructor", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            total: courses.length,
            data: courses
        });

    } catch (error) {
        console.error("Get all admin courses error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch all courses"
        });
    }
};

module.exports = {
    createCourse,
    getMyCourses,
    updateCourse,
    deleteCourse,
    archiveCourse,
    submitCourse,
    getPendingCourses,
    approveCourse,
    restoreCourse,
    rejectCourse,
    getPublishedCourses,
    getPublishedCourseById,
    getAllAdminCourses
};