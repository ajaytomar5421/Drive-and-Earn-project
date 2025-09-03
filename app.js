const qs = (s) => document.querySelector(s);

// Create trip
qs("#tripForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  const res = await fetch("/api/trips", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (res.ok) {
    qs("#createResult").innerHTML = `<div class="trip"><b>Trip created!</b><br>ID: ${json.id}<br>${json.from} → ${json.to}</div>`;
    e.target.reset();
  } else qs("#createResult").textContent = json.error;
});

// Search trips
qs("#searchForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const params = new URLSearchParams(new FormData(e.target));
  const res = await fetch("/api/trips?" + params.toString());
  const trips = await res.json();
  const list = qs("#tripsList");
  list.innerHTML = trips.length ? "" : "No trips found";
  trips.forEach((t) => {
    const el = document.createElement("div");
    el.className = "trip";
    el.innerHTML = `
      <div><b>${t.driverName}</b> (ID: ${t.id})</div>
      <div>${t.from} → ${t.to} | Seats: ${t.seats} | ₹${t.reward}</div>
      <input placeholder="Your name" class="reqName"/>
      <button class="reqBtn">Request Seat</button>
    `;
    list.appendChild(el);

    el.querySelector(".reqBtn").addEventListener("click", async () => {
      const passengerName = el.querySelector(".reqName").value;
      if (!passengerName) return alert("Enter your name");
      await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tripId: t.id, passengerName }),
      });
      alert("Request sent!");
    });
  });
});

// Load requests
qs("#loadRequests").addEventListener("click", async () => {
  const tripId = qs("#driverTripId").value.trim();
  if (!tripId) return alert("Enter Trip ID");
  const res = await fetch("/api/requests?tripId=" + tripId);
  const requests = await res.json();
  const list = qs("#requestsList");
  list.innerHTML = requests.length ? "" : "No requests";
  requests.forEach((r) => {
    const el = document.createElement("div");
    el.className = "trip";
    el.innerHTML = `
      <div><b>${r.passengerName}</b> — ${r.status}</div>
      <button class="accept">Accept</button>
      <button class="reject">Reject</button>
    `;
    list.appendChild(el);
    el.querySelector(".accept").addEventListener("click", () => respond(r.id, "accept"));
    el.querySelector(".reject").addEventListener("click", () => respond(r.id, "reject"));
  });
});

async function respond(id, action) {
  const res = await fetch("/api/requests/" + id + "/respond", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action }),
  });
  const json = await res.json();
  if (res.ok) alert("Updated: " + json.status);
}
