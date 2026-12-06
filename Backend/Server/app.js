const express = require("express");
const eventController = require("./0_presentation/eventController");
const ticketController = require("./0_presentation/ticketController");
const cameraController = require("./0_presentation/cameraController");
const userController = require("./0_presentation/userController");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "8mb" }));
app.post("/events", eventController.postEvent);
app.post("/cameras", cameraController.postCamera);
app.post("/tickets", ticketController.postTicket);
app.post("/tickets/:id/evidence", ticketController.uploadEvidence);
app.post(
    "/tickets/:id/video",
    (req, res, next) => {
        express.raw({ type: "video/mp4", limit: "100mb" })(req, res, (err) => {
            if (!err) return next();
            if (err.type === "entity.too.large") {
                return res.status(413).json({ message: "Violation video must be no larger than 100 MB" });
            }
            console.error("POST ticket video request error:", err.message);
            return res.status(400).json({ message: "Could not read violation video" });
        });
    },
    ticketController.uploadVideo
);
app.post("/users", userController.postUser);
app.get("/events/:id", eventController.getEvent);
app.get("/tickets", ticketController.getTickets);
app.get("/tickets/:id", ticketController.getTicket);
app.patch("/tickets/:id/payment", ticketController.updatePayment);
app.get("/cameras/:id", cameraController.getCamera);
app.get("/users/:id", userController.getUser);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static('public'));

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
