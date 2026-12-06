const { get, insertAndReturn } = require("./dbhelpersreporistoryAIrefactored");

exports.findById = (id) =>
    get("SELECT * FROM users WHERE user_id = ?", [id]);

exports.insert = (user) =>
    insertAndReturn(
        "INSERT INTO users (username, password_) VALUES (?, ?)",
        [user.username, user.password],
        "SELECT * FROM users WHERE internal_id = ?"
    );
