const { get, insertAndReturn } = require("./dbhelpersreporistoryAIrefactored");

exports.findById = (id) =>
    get("SELECT * FROM events WHERE id = ?", [id]);

exports.insert = (event) =>
    insertAndReturn(
        `INSERT INTO events
            (user_id, event_type, street_loc, latitude, longitude, video_number, timestamp, timestamp_seconds, frame, inrealtime)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [event.user_id, event.event_type, event.street_loc, event.latitude, event.longitude,
            event.video_number, event.timestamp, event.timestamp_seconds, event.frame, event.inrealtime],
        "SELECT * FROM events WHERE id = ?"
    );
