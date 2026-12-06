// Persistence layer: talks to the database and hide all SQL details from the rest of your SW
const { get, all, insertAndReturn, updateAndReturn } = require("./dbhelpersreporistoryAIrefactored");

const SELECT_BY_ID = "SELECT * FROM tickets WHERE id = ?";

exports.findById = (id) => get(SELECT_BY_ID, [id]);

exports.findAll = () => all("SELECT * FROM tickets ORDER BY id DESC");

exports.insert = (ticket) =>
    insertAndReturn(
        "INSERT INTO tickets (user_id, violation, street_loc, price, is_paid, inrealtime) VALUES (?, ?, ?, ?, ?, ?)",
        [ticket.user_id, ticket.violation, ticket.street_loc, ticket.price, ticket.is_paid, ticket.inrealtime],
        SELECT_BY_ID
    );

// These two return null when no ticket has that id.
exports.updateEvidencePath = (id, evidencePath) =>
    updateAndReturn("UPDATE tickets SET evidence_path = ? WHERE id = ?", [evidencePath, id], SELECT_BY_ID, [id]);

exports.updatePaidStatus = (id, isPaid) =>
    updateAndReturn("UPDATE tickets SET is_paid = ? WHERE id = ?", [isPaid, id], SELECT_BY_ID, [id]);
