const express = require("express");

const app = express();

const users = {
  1: {
    id: 1,
    name: "Prince",
    email: "princeraval1706@gmail.com"
  },

  2: {
    id: 2,
    name: "omraj",
    email: "omraj@example.com"
  }
};

// In a real app this would come from a verified session/token.
// Here we resolve the authenticated user from the Authorization header.
function getAuthenticatedUser(req) {
  const auth = req.headers.authorization || "";
  const match = auth.match(/^Bearer\s+(\d+)$/);
  if (!match) return null;
  return users[match[1]] || null;
}

app.get("/api/users/:id", (req, res) => {
  const user = users[req.params.id];

  if (!user) {
    return res.status(404).json({
      message: "User not found"
    });
  }

  const requester = getAuthenticatedUser(req);
  if (!requester) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  // Authorization check: a user may only access their own record
  // unless they are an admin.
  const isAdmin = requester.id === 1; // Prince is the admin
  if (requester.id !== user.id && !isAdmin) {
    return res.status(403).json({
      message: "You are not allowed to access this user's data"
    });
  }

  res.json(user);
});

app.listen(5000, () => {
  console.log("IDOR lab running on http://localhost:5000");
});