const { io } = require("socket.io-client");
const jwt = require("jsonwebtoken");

const tokenA = jwt.sign({ id: "60000000000000000000000A", username: "UserA", isGuest: false }, "your_jwt_secret_here");
const tokenB = jwt.sign({ id: "60000000000000000000000B", username: "UserB", isGuest: false }, "your_jwt_secret_here");

// Wait, I need the actual JWT_SECRET.
