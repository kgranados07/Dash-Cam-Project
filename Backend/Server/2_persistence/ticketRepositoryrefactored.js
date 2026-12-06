// Persistence layer: talks to the database and hide all SQL details from the rest of your SW
const db = require("../3_config/db"); // imports the database connection info from db.js (next layer - 3_config)

// I kept repeating the same Promise code in every function, so I moved it into 3 small helper functions

// helper for queries that return ONE record (SELECT ... WHERE id = ?)
function getOne(sql, params) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err); // if there's error in this query, then reject the operation
            else resolve(row); // if not, then return the corresponding record (row)
        });
    });
}

// helper for queries that return ALL the records
function getAll(sql) {
    return new Promise((resolve, reject) => {
        db.all(sql, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

// helper for INSERT and UPDATE, it gives back the new id and how many rows changed
function runSql(sql, params) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) { // function() not arrow, so "this" works
            if (err) return reject(err);
            resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
}

// SQL query to extract data from db
exports.findById = async (id) => {
    await db.ready; // wait until the db is ready
    return getOne("SELECT * FROM tickets WHERE id = ?", [id]);
};

exports.findAll = async () => {
    await db.ready;
    return getAll("SELECT * FROM tickets ORDER BY id DESC");
};

exports.insert = async (ticket) => {
    await db.ready;
    const sql = "INSERT INTO tickets (user_id, violation, street_loc, price, is_paid, inrealtime) VALUES (?, ?, ?, ?, ?, ?)";
    const params = [ticket.user_id, ticket.violation, ticket.street_loc, ticket.price, ticket.is_paid, ticket.inrealtime];
    const result = await runSql(sql, params);
    return getOne("SELECT * FROM tickets WHERE id = ?", [result.lastID]); // get the new ticket back
};

exports.updateEvidencePath = async (id, evidencePath) => {
    await db.ready;
    const result = await runSql("UPDATE tickets SET evidence_path = ? WHERE id = ?", [evidencePath, id]);
    if (result.changes === 0) return null; // no ticket with that id
    return getOne("SELECT * FROM tickets WHERE id = ?", [id]);
};

exports.updatePaidStatus = async (id, isPaid) => {
    await db.ready;
    const result = await runSql("UPDATE tickets SET is_paid = ? WHERE id = ?", [isPaid, id]);
    if (result.changes === 0) return null; // no ticket with that id
    return getOne("SELECT * FROM tickets WHERE id = ?", [id]);
};