const { get, insertAndReturn } = require("./dbhelpersreporistoryAIrefactored");

exports.findById = (id) =>
    get("SELECT * FROM cameras WHERE id = ?", [id]);

exports.insert = (camera) =>
    insertAndReturn(
        "INSERT INTO cameras (user_id, camera_name) VALUES (?, ?)",
        [camera.user_id, camera.camera_name],
        "SELECT * FROM cameras WHERE id = ?"
    );
