import { DbService } from "../services/db.service.js";
const searchUsers = async (req, res, next) => {
  try {
    const query = (req.query.q || "").toLowerCase();
    const users = await DbService.getUsers();
    const filtered = users.filter(
      (u) => u.id !== req.user?.id && (u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query))
    );
    res.json({
      success: true,
      users: filtered
    });
  } catch (err) {
    next(err);
  }
};
export {
  searchUsers
};
