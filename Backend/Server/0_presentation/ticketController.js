// Presentation layer: the controller does NOT access the DB directly, this delegates to the service
const TicketService = require("../1_business/ticketService");
const fs = require("fs");
const path = require("path");

const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
const MAX_VIOLATION_VIDEO_BYTES = 100 * 1024 * 1024;

exports.getTickets = async (req, res) => {
    try {
        return res.json(await TicketService.getTickets());
    } catch (err) {
        console.error("GET tickets error:", err.message);
        return res.status(500).json({ message: "Could not load tickets" });
    }
};

// Controller function: Get a specific order by ID
// This is mapped in Express server with: app.get("/orders/:id", orderController.getOrder)
exports.getTicket = async(req, res) => {
    try {

        // Extract the :id parameter from the request URL and convert it to an base10 integer
        // Example: GET /orders/1 -> orderId = 1
        const TicketId = parseInt(req.params.id, 10);
        // Delegate to Business layer: ask the service to retrieve the order by ID
        const ticket = await TicketService.getTicketById(TicketId);

        // If no order is found, then return 404 not found error message
        if(!ticket) {
            return res.status(404).json({message: "ticket not found lol jk lmao"});
        }
        // If order does exit, then return it as a JSON response to the client (to browser, react app, etc.)
        res.json(ticket);

    } catch (err) {
        // Error handling: log the error and return 500 internal server error
        console.error("Controller Error:", err.message);
        res.status(500).json({message: "Internal Server Error"});
    }
}

exports.postTicket = async (req, res) => {
    try {
        const ticket = await TicketService.createTicket(req.body);
        return res.status(201).json(ticket);
    } catch (err) {
        if (err.message.startsWith("Invalid ticket:")) {
            return res.status(400).json({ message: err.message });
        }
        console.error("POST ticket error:", err.message);
        return res.status(500).json({ message: "Could not save ticket" });
    }
};

exports.uploadEvidence = async (req, res) => {
    const ticketId = Number(req.params.id);
    if (!Number.isSafeInteger(ticketId) || ticketId <= 0) {
        return res.status(400).json({ message: "Invalid ticket ID" });
    }

    const encodedImage = req.body?.image_base64;
    if (typeof encodedImage !== "string" || !encodedImage) {
        return res.status(400).json({ message: "image_base64 is required" });
    }

    const image = Buffer.from(encodedImage, "base64");
    const isJpeg = image.length >= 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
    if (image.length > MAX_EVIDENCE_BYTES || !isJpeg) {
        return res.status(400).json({ message: "Evidence must be a JPEG no larger than 5 MB" });
    }

    try {
        const ticket = await TicketService.getTicketById(ticketId);
        if (!ticket) return res.status(404).json({ message: "Ticket not found" });

        const evidenceDirectory = path.join(__dirname, "..", "uploads", "tickets");
        const filename = `ticket_${ticketId}.jpg`;
        const filePath = path.join(evidenceDirectory, filename);
        await fs.promises.mkdir(evidenceDirectory, { recursive: true });
        await fs.promises.writeFile(filePath, image);

        const evidencePath = `/uploads/tickets/${filename}`;
        const updatedTicket = await TicketService.attachEvidence(ticketId, evidencePath);
        if (!updatedTicket) return res.status(404).json({ message: "Ticket not found" });
        return res.json(updatedTicket);
    } catch (err) {
        console.error("POST ticket evidence error:", err.message);
        return res.status(500).json({ message: "Could not save ticket evidence" });
    }
};

exports.uploadVideo = async (req, res) => {
    const ticketId = Number(req.params.id);
    if (!Number.isSafeInteger(ticketId) || ticketId <= 0) {
        return res.status(400).json({ message: "Invalid ticket ID" });
    }

    const video = req.body;
    const isMp4 = Buffer.isBuffer(video) && video.length >= 12 && video.toString("ascii", 4, 8) === "ftyp";
    if (!isMp4 || video.length > MAX_VIOLATION_VIDEO_BYTES) {
        return res.status(400).json({ message: "Violation video must be an MP4 no larger than 100 MB" });
    }

    try {
        const ticket = await TicketService.getTicketById(ticketId);
        if (!ticket) return res.status(404).json({ message: "Ticket not found" });

        const videoDirectory = path.join(__dirname, "..", "uploads", "tickets");
        const filename = `ticket_${ticketId}.mp4`;
        const filePath = path.join(videoDirectory, filename);
        await fs.promises.mkdir(videoDirectory, { recursive: true });
        await fs.promises.writeFile(filePath, video);

        const videoPath = `/uploads/tickets/${filename}`;
        const updatedTicket = await TicketService.attachVideo(ticketId, videoPath);
        if (!updatedTicket) return res.status(404).json({ message: "Ticket not found" });
        return res.json(updatedTicket);
    } catch (err) {
        console.error("POST ticket video error:", err.message);
        return res.status(500).json({ message: "Could not save ticket video" });
    }
};

exports.updatePayment = async (req, res) => {
    try {
        const ticket = await TicketService.updatePaidStatus(req.params.id, req.body?.is_paid);
        if (!ticket) return res.status(404).json({ message: "Ticket not found" });
        return res.json(ticket);
    } catch (err) {
        if (err.message.startsWith("Invalid ticket:")) {
            return res.status(400).json({ message: err.message });
        }
        console.error("PATCH ticket payment error:", err.message);
        return res.status(500).json({ message: "Could not update ticket payment status" });
    }
};