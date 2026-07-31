const jwt = require('jsonwebtoken');

module.exports = (socket, next) => {
  // 1) Check session via express-session
  const session = socket.request.session;
  if (session && session.user) {
    socket.user = session.user;
    return next();
  }

  // 2) Client can send token in auth payload: io("url", { auth: { token: "..." } })
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error('Authentication error: No token provided'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error('Authentication error: Invalid token'));
  }
};
