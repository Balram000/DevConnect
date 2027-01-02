import Report from '../models/report.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// @desc    Submit a content or user report
// @route   POST /api/v1/reports
// @access  Private
export const createReport = asyncHandler(async (req, res) => {
  const { reportedUser, reportedPost, reportedProject, reason, category, description } = req.body;

  if (!reason || !reason.trim()) {
    return res.status(400).json(new ApiResponse(400, null, 'Report reason is required'));
  }

  if (!reportedUser && !reportedPost && !reportedProject) {
    return res.status(400).json(new ApiResponse(400, null, 'Report target is required'));
  }

  const report = await Report.create({
    reporter: req.user._id,
    reportedUser: reportedUser || undefined,
    reportedPost: reportedPost || undefined,
    reportedProject: reportedProject || undefined,
    reason: reason.trim(),
    category: category || 'other',
    description: description?.trim() || '',
    history: [
      {
        status: 'pending',
        note: 'Report submitted',
        actor: req.user._id,
      },
    ],
  });

  res.status(201).json(new ApiResponse(201, report, 'Report submitted successfully'));
});
