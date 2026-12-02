const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Interns = require('../Models/Inters-students');
const User = require('../Models/Users');
const Internship = require('../Models/Interships');
const authMiddleware = require('../Middlewares/middleware');
const { getAllInternships } = require('../controllers/internshipController');
const { getAllProjects } = require('../controllers/ourWorkController');
const { getPublicTeamMembers } = require('../controllers/teamController');
const { sendInternshipEnrollmentEmail } = require('../utils/emailService');

router.get('/internships', (req, res, next) => {
  req.query.isPublished = 'true';
  if (!req.query.page) {
    req.query.page = 'internships';
  }
  return getAllInternships(req, res, next);
});

router.get('/projects', (req, res, next) => {
  req.query.isPublished = 'true';
  return getAllProjects(req, res, next);
});

router.get('/team', (req, res, next) => {
  return getPublicTeamMembers(req, res, next);
});

router.post('/internships/enroll', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required to enroll' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const {
      interncourse,
      interncollege,
      collegeEnrollmentNumber,
      appliedInternshipId,
    } = body;

    const course = typeof interncourse === 'string' ? interncourse.trim() : '';
    const college = typeof interncollege === 'string' ? interncollege.trim() : '';
    const enrollmentNumber = typeof collegeEnrollmentNumber === 'string' ? collegeEnrollmentNumber.trim() : '';

    if (!course || !college || !enrollmentNumber || course.length > 120 || college.length > 200 || enrollmentNumber.length > 80) {
      return res.status(400).json({ success: false, message: 'Enter a valid course, college name and enrollment number' });
    }

    if (!mongoose.isValidObjectId(appliedInternshipId)) {
      return res.status(400).json({ success: false, message: 'Choose a valid career opportunity' });
    }

    const [user, internship] = await Promise.all([
      User.findById(req.user._id).select('_id username useremail').lean(),
      Internship.findOne({ _id: appliedInternshipId, isPublished: true })
        .select('internshiptitle internshipduration interstartdate')
        .lean(),
    ]);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required to enroll' });
    }
    if (!internship) {
      return res.status(404).json({ success: false, message: 'This career opportunity is no longer available' });
    }

    const existingEnrollment = await Interns.exists({
      userId: user._id,
      appliedInternshipId: internship._id,
    });
    if (existingEnrollment) {
      return res.status(409).json({ success: false, message: 'You have already applied for this career opportunity' });
    }

    const entry = await Interns.create({
      internname: user.username,
      internemail: user.useremail,
      interncourse: course,
      interncollege: college,
      collegeEnrollmentNumber: enrollmentNumber,
      userId: user._id,
      appliedInternshipId: internship._id,
      appliedInternshipTitle: internship.internshiptitle,
      appliedInternshipDuration: internship.internshipduration,
      appliedInternshipStartDate: internship.interstartdate || null,
      status: 'active',
      page: 'internships',
    });

    // Send enrollment email asynchronously without blocking response
    sendInternshipEnrollmentEmail({
      to: user.useremail,
      username: user.username,
      internshipTitle: internship.internshiptitle,
      internshipDuration: internship.internshipduration,
      startDate: internship.interstartdate || null,
      userDetails: {
        name: user.username,
        email: user.useremail,
        course,
        college,
      },
    })
      .then((emailResult) => {
        if (emailResult.success) {
          console.log('[ENROLL] Confirmation email sent successfully');
        } else if (emailResult.skipped) {
          console.log('[ENROLL] Email notification skipped:', emailResult.message);
        } else {
          console.warn('[ENROLL] Email sending returned failure:', emailResult.message);
        }
      })
      .catch((emailError) => {
        console.error('[ENROLL] Email sending failed:', emailError.message || emailError);
      });

    res.status(201).json({
      success: true,
      message: 'Enrollment successful. A confirmation email will be sent to your email address.',
      data: entry,
    });
  } catch (error) {
    console.error('[ENROLL] Unable to complete enrollment:', error.message);
    res.status(500).json({ success: false, message: 'Unable to complete enrollment' });
  }
});

module.exports = router;
