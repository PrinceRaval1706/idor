const path = require("path");
const express = require("express");

const app = express();

const users = {
  1: {
    id: 1,
    name: "Prince",
    email: "princeraval1706@gmail.com",
    role: "admin"
  },
  2: {
    id: 2,
    name: "omraj",
    email: "omraj@example.com",
    role: "user"
  }
};

// In a real app this would come from a verified session/token.
// Here we resolve the authenticated user from the Authorization header.
function getAuthenticatedUser(req) {
  const auth = req.headers.authorization || "";
  const match = auth.match(/^Bearer\s+(\d+)$/);
  if (!match) return null;
  const id = match[1];
  return Object.hasOwn(users, id) ? users[id] : null;
}

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "IDOR lab API is running",
    endpoints: ["GET /api/users/:id"]
  });
});

app.get("/api/users/:id", (req, res) => {
  const requester = getAuthenticatedUser(req);
  if (!requester) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  const targetId = req.params.id;
  if (!/^\d+$/.test(targetId)) {
    return res.status(400).json({
      message: "Invalid user ID"
    });
  }

  const requestedId = Number(targetId);
  const isAdmin = requester.id === 1; // Prince is the admin
  if (requester.id !== requestedId && !isAdmin) {
    return res.status(403).json({
      message: "You are not allowed to access this user's data"
    });
  }

  if (!Object.hasOwn(users, targetId)) {
    return res.status(404).json({
      message: "User not found"
    });
  }

  res.json(users[targetId]);
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`IDOR lab running on http://localhost:${PORT}`);
  });
}

module.exports = app;
