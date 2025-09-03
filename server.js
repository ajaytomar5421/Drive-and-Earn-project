const express = require("express");
const bodyParser = require("body-parser");
const { Low, JSONFile } = require("lowdb");
const { nanoid } = require("nanoid");
const path = require("path");

const app = express();
app.use(bodyParser.json());
app.use(express.static("public"));

// Setup database
const file = path.join(__dirname, "db.json");
const adapter = new JSONFile(file);
const db = new Low(adapter);

async function initDb() {
  await db.read();
  db.data ||= { trips: [], requests: [] };
  await db.write();
}
initDb();

// Search helper
function matches(a, b) {
  return a.toLowerCase().includes(b.toLowerCase());
}

// Get trips
app.get("/api/trips", async (req, res) => {
  await db.read();
  const { from, to } = req.query;
  let trips = db.data.trips;
  if (from) trips = trips.filter((t) => matches(t.from, from));
  if (to) trips = trips.filter((t) => matches(t.to, to));
  res.json(trips);
});

// Create a trip
app.post("/api/trips", async (req, res) => {
  const { driverName, from, to, time, seats, reward } = req.body;
  if (!driverName || !from || !to)
    return res.status(400).json({ error: "driverName, from, to required" });

  const trip = {
    id: nanoid(),
    driverName,
    from,
    to,
    time: time || null,
    seats: seats ? Number(seats) : 1,
    reward: reward ? Number(reward) : 0,
    createdAt: Date.now(),
  };
  await db.read();
  db.data.trips.push(trip);
  await db.write();
  res.json(trip);
});

// Passenger requests a trip
app.post("/api/requests", async (req, res) => {
  const { tripId, passengerName, message } = req.body;
  if (!tripId || !passengerName)
    return res.status(400).json({ error: "tripId and passengerName required" });

  await db.read();
  const trip = db.data.trips.find((t) => t.id === tripId);
  if (!trip) return res.status(404).json({ error: "trip not found" });

  const request = {
    id: nanoid(),
    tripId,
    passengerName,
    message: message || "",
    status: "pending",
    createdAt: Date.now(),
  };
  db.data.requests.push(request);
  await db.write();
  res.json(request);
});

// Get requests for a trip
app.get("/api/requests", async (req, res) => {
  const { tripId } = req.query;
  await db.read();
  let items = db.data.requests;
  if (tripId) items = items.filter((r) => r.tripId === tripId);
  res.json(items);
});

// Driver responds to a request
app.post("/api/requests/:id/respond", async (req, res) => {
  const { id } = req.params;
  const { action } = req.body;
  if (!["accept", "reject"].includes(action))
    return res.status(400).json({ error: "invalid action" });

  await db.read();
  const r = db.data.requests.find((x) => x.id === id);
  if (!r) return res.status(404).json({ error: "request not found" });
  r.status = action === "accept" ? "accepted" : "rejected";
  await db.write();
  res.json(r);
});

// Admin endpoint (see all data)
app.get("/api/admin", async (req, res) => {
  await db.read();
  res.json(db.data);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`✅ Server running on http://localhost:${PORT}`)
);
