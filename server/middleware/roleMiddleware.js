/**
 * Middleware: Role-based access control.
 * Must be used AFTER authMiddleware (requires req.user).
 *
 * Usage: roleMiddleware('agent')  or  roleMiddleware('customer', 'agent')
 */
const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized — authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden — requires role: ${allowedRoles.join(' or ')}`,
      });
    }

    next();
  };
};

module.exports = roleMiddleware;
