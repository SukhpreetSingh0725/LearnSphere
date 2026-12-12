
const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");
const crypto = require("crypto");

const Certificate = require("../models/Certificate");
const Progress = require("../models/Progress");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const User = require("../models/User");
const Section = require("../models/Section");
const Lesson = require("../models/Lesson");

const downloadCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You must be enrolled in this course",
      });
    }

    const course = await Course.findById(courseId).select("title");
    const student = await User.findById(studentId).select("name");

    if (!course || !student) {
      return res.status(404).json({
        success: false,
        message: "Course or student not found",
      });
    }

    const sections = await Section.find({ course: courseId }).select("_id");
    const sectionIds = sections.map((section) => section._id);

    const totalLessons = await Lesson.countDocuments({
      section: { $in: sectionIds },
    });

    const progress = await Progress.findOne({
      student: studentId,
      course: courseId,
    });

    const completedLessonIds = progress?.completedLessons || [];
    const completedCount = await Lesson.countDocuments({
    _id: { $in: completedLessonIds },
    section: { $in: sectionIds },
    });

    if (
      totalLessons === 0 ||
      completedCount !== totalLessons ||
      !progress?.completedAt
    ) {
      return res.status(403).json({
        success: false,
        message: "Complete all course lessons to get your certificate",
      });
    }

    let certificate = await Certificate.findOne({
      student: studentId,
      course: courseId,
    });

    if (!certificate) {
      try {
        certificate = await Certificate.create({
          student: studentId,
          course: courseId,
          certificateId: `LS-${crypto.randomUUID()}`,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;

        certificate = await Certificate.findOne({
          student: studentId,
          course: courseId,
        });
      }
    }

    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 50,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="LearnSphere-Certificate.pdf"`
    );

    doc.pipe(res);
    const width = doc.page.width;
    const height = doc.page.height;

    // Premium color palette
    const navy = "#142B4A";
    const gold = "#C49A45";
    const cream = "#FAF7EF";
    const muted = "#64748B";

    // Background
    doc.rect(0, 0, width, height).fill(cream);

    // Outer decorative border
    doc.rect(18, 18, width - 36, height - 36)
    .lineWidth(4)
    .stroke(navy);

    // Inner gold border
    doc.rect(27, 27, width - 54, height - 54)
    .lineWidth(1.5)
    .stroke(gold);

    // Corner decorative accents
    const corners = [
    [38, 38],
    [width - 38, 38],
    [38, height - 38],
    [width - 38, height - 38],
    ];

    corners.forEach(([x, y]) => {
    doc.circle(x, y, 4).fill(gold);
    });

    // Subtle central watermark
    doc.save();
    doc.opacity(0.06);
    doc.circle(width / 2, height / 2 + 5, 105)
    .lineWidth(3)
    .stroke(navy);
    doc.circle(width / 2, height / 2 + 5, 92)
    .lineWidth(1.5)
    .stroke(gold);
    doc.fontSize(42)
    .fillColor(navy)
    .text("LS", width / 2 - 45, height / 2 - 20, {
        width: 90,
        align: "center",
    });
    doc.restore();

    // Brand
    doc.fontSize(19)
    .fillColor(navy)
    .font("Helvetica-Bold")
    .text("LEARNSPHERE", 50, 65, {
        align: "center",
        characterSpacing: 3,
    });

    doc.moveTo(width / 2 - 65, 95)
    .lineTo(width / 2 + 65, 95)
    .lineWidth(2)
    .stroke(gold);

    // Main heading
    doc.font("Helvetica-Bold")
    .fontSize(32)
    .fillColor(navy)
    .text("CERTIFICATE", 50, 115, {
        align: "center",
        characterSpacing: 2,
    });

    doc.font("Helvetica")
    .fontSize(17)
    .fillColor(gold)
    .text("OF COMPLETION", 50, 155, {
        align: "center",
        characterSpacing: 4,
    });

    // Presentation text
    doc.fontSize(13)
    .fillColor(muted)
    .text("This certificate is proudly presented to", 50, 205, {
        align: "center",
    });

    // Student name
    doc.font("Helvetica-Bold")
    .fontSize(34)
    .fillColor(navy)
    .text(student.name, 75, 240, {
        width: width - 150,
        align: "center",
    });

    // Gold underline
    doc.moveTo(width / 2 - 100, 285)
    .lineTo(width / 2 + 100, 285)
    .lineWidth(2)
    .stroke(gold);

    // Course completion text
    doc.font("Helvetica")
    .fontSize(14)
    .fillColor(muted)
    .text("for successfully completing the course", 50, 310, {
        align: "center",
    });

    // Course title
    doc.font("Helvetica-Bold")
    .fontSize(23)
    .fillColor(navy)
    .text(course.title, 75, 340, {
        width: width - 150,
        align: "center",
    });

    // Completion date
    doc.font("Helvetica")
    .fontSize(11)
    .fillColor(muted)
    .text(
        `COMPLETION DATE: ${new Date(progress.completedAt).toLocaleDateString("en-IN")}`,
        50,
        405,
        { align: "center", characterSpacing: 1 }
    );

    // Bottom separator
    doc.moveTo(100, 445)
    .lineTo(width - 100, 445)
    .lineWidth(0.8)
    .stroke(gold);

    // Certificate ID
    doc.fontSize(10)
    .fillColor(muted)
    .text(`Certificate ID: ${certificate.certificateId}`, 50, 465, {
        align: "center",
    });

    // Footer
    doc.font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(navy)
    .text("LEARN • GROW • ACHIEVE", 50, 495, {
        align: "center",
        characterSpacing: 2,
    });

    doc.end();


    
  } catch (error) {
    console.error("Certificate generation error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to generate certificate",
      });
    }

    res.end();
  }
};

module.exports = {
  downloadCertificate,
};
