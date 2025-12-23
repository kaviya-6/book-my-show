const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema({
  showId: String,
  seatId: String,
  status: {
    type: String,
    enum: ["AVAILABLE", "HELD", "BOOKED"],
    default: "AVAILABLE"
  },
  heldBy: String,
  holdExpiresAt: Date
});

// TTL index → auto release after 1 minute
seatSchema.index(
  { holdExpiresAt: 1 },
  { expireAfterSeconds: 0 }
);

module.exports = mongoose.model("Seat", seatSchema);
