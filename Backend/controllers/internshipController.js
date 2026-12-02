const Internship = require('../Models/Interships');

async function getAllInternships(req, res) {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.page) query.page = req.query.page;
    if (req.query.isPublished !== undefined) query.isPublished = req.query.isPublished === 'true';

    const internships = await Internship.find(query).sort({ interstartdate: -1 }).lean();
    res.json({ success: true, data: internships });
  } catch (err) {
    console.error('[internshipController] Unable to load career opportunities:', err.message);
    res.status(500).json({ success: false, message: 'Unable to load career opportunities' });
  }
}

async function getInternshipById(req, res) {
  try {
    const internship = await Internship.findById(req.params.id);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Career opportunity not found' });
    }
    res.json({ success: true, data: internship });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Unable to fetch career opportunity' });
  }
}

async function createInternship(req, res) {
  try {
    const { internshiptitle, internshipdescription, internshipduration, internshipfees, internshipimage, interstartdate, status, page, isPublished } = req.body;

    const internship = await Internship.create({
      internshiptitle,
      internshipdescription,
      internshipduration,
      internshipfees: internshipfees !== undefined && internshipfees !== null ? Number(internshipfees) : 0,
      internshipimage,
      interstartdate,
      status: status || 'upcoming',
      page: page || 'internships',
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
    });

    res.status(201).json({ success: true, data: internship, message: 'Career opportunity created successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Unable to create career opportunity' });
  }
}

async function updateInternship(req, res) {
  try {
    const internship = await Internship.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!internship) {
      return res.status(404).json({ success: false, message: 'Career opportunity not found' });
    }

    res.json({ success: true, data: internship, message: 'Career opportunity updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Unable to update career opportunity' });
  }
}

async function deleteInternship(req, res) {
  try {
    const internship = await Internship.findByIdAndDelete(req.params.id);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Career opportunity not found' });
    }
    res.json({ success: true, message: 'Career opportunity deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Unable to delete career opportunity' });
  }
}

module.exports = {
  getAllInternships,
  getInternshipById,
  createInternship,
  updateInternship,
  deleteInternship,
};
