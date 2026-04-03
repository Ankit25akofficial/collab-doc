const WorkspaceMember = require('../models/WorkspaceMember');

const roleMiddleware = (...allowedRoles) => async (req, res, next) => {
  try {
    const workspaceId = req.params.workspaceId || req.body.workspaceId;
    if (!workspaceId) return res.status(400).json({ message: 'Workspace ID required' });

    const member = await WorkspaceMember.findOne({
      workspace: workspaceId,
      user: req.user._id,
    });

    if (!member) return res.status(403).json({ message: 'Not a member of this workspace' });
    if (!allowedRoles.includes(member.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    req.member = member;
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Role check failed', error: error.message });
  }
};

module.exports = roleMiddleware;
