const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const Seat = require("./models/Seat");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static("public"));

mongoose.connect(
  "mongodb+srv://bmsuser:bms1234@kavya.yhg1q.mongodb.net/?appName=kavya"
)
.then(() => console.log("MongoDB Atlas Connected"))
.catch(err => console.error(err));

// --- REST APIs remain mostly the same ---

// Seed Show
app.post("/seed", async (req, res) => {
  const showId = uuidv4();
  const seats = [];
  for (let i = 1; i <= 30; i++) {
    seats.push({ showId, seatId: `A${i}` });
  }
  await Seat.insertMany(seats);
  res.json({ showId });
});

// Get seats
app.get("/seats/:showId", async (req, res) => {
  const seats = await Seat.find({ showId: req.params.showId });
  res.json(seats);
});

// Hold seat
app.post("/hold", async (req, res) => {
  const { showId, seatId, name } = req.body;
  const seat = await Seat.findOne({ showId, seatId });

  if (!seat || seat.status !== "AVAILABLE") {
    return res.status(400).json({ msg: "Seat not available" });
  }

  seat.status = "HELD";
  seat.heldBy = name;
  seat.holdExpiresAt = new Date(Date.now() + 60 * 1000);
  await seat.save();

  io.to(showId).emit("seatUpdate", await Seat.find({ showId })); // send update to all clients
  res.json(seat);
});

// Confirm payment
app.post("/confirm", async (req, res) => {
  const { showId, seatId, name } = req.body;
  const seat = await Seat.findOne({ showId, seatId });

  if (!seat || seat.status !== "HELD" || seat.heldBy !== name) {
    return res.status(400).json({ msg: "Cannot confirm seat" });
  }

  seat.status = "BOOKED";
  seat.holdExpiresAt = null;
  await seat.save();

  io.to(showId).emit("seatUpdate", await Seat.find({ showId }));
  res.json(seat);
});

// Auto release expired seats every 5 seconds
setInterval(async () => {
  const expiredSeats = await Seat.find({
    status: "HELD",
    holdExpiresAt: { $lt: new Date() }
  });

  if (expiredSeats.length > 0) {
    for (const seat of expiredSeats) {
      seat.status = "AVAILABLE";
      seat.heldBy = null;
      seat.holdExpiresAt = null;
      await seat.save();
      io.to(seat.showId).emit("seatUpdate", await Seat.find({ showId: seat.showId }));
    }
  }
}, 5000);

// --- Socket.IO ---
io.on("connection", (socket) => {
  console.log("A user connected");

  socket.on("joinShow", (showId) => {
    socket.join(showId);
    console.log(`User joined show: ${showId}`);
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected");
  });
});

server.listen(5173, () =>
  console.log("Server running at http://localhost:5173")
);
