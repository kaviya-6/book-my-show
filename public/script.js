const seatSelect = document.getElementById("seat");
const showIdInput = document.getElementById("showId");
const seatsDiv = document.getElementById("seats");
const statusP = document.getElementById("status");

// Populate seat dropdown
function populateSeatDropdown() {
  seatSelect.innerHTML = "";
  for (let i = 1; i <= 30; i++) {
    seatSelect.innerHTML += `<option value="A${i}">A${i}</option>`;
  }
}
populateSeatDropdown();

// Seed Show
async function seedShow() {
  const res = await fetch("/seed", { method: "POST" });
  const data = await res.json();
  showIdInput.value = data.showId;
  loadSeats();
}

// Load seats from DB
async function loadSeats() {
  const showId = showIdInput.value.trim();
  if (!showId) return;

  const res = await fetch(`/seats/${showId}`);
  const seats = await res.json();

  seatsDiv.innerHTML = "";

  seats.forEach(s => {
    seatsDiv.innerHTML += `
      <div class="seat ${s.status}">
        <b>${s.seatId}</b><br>
        ${s.status}
        ${s.status === "HELD" ? "<br>(Held)" : ""}
        ${s.status === "BOOKED" ? "<br>(Booked)" : ""}
      </div>
    `;
  });
}

// Hold seat
async function holdSeat() {
  const body = {
    showId: showIdInput.value,
    seatId: seatSelect.value,
    name: document.getElementById("name").value
  };

  const res = await fetch("/hold", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  statusP.innerText = res.ok ? "Seat Held (1 min)" : "Hold Failed";
  loadSeats();
}

// Confirm seat
async function confirmSeat() {
  const body = {
    showId: showIdInput.value,
    seatId: seatSelect.value,
    name: document.getElementById("name").value
  };

  const res = await fetch("/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  statusP.innerText = res.ok ? "Seat Booked" : "Payment Failed";
  loadSeats();
}

// 🔁 AUTO REFRESH EVERY 5 SECONDS (MULTI TAB SYNC)
setInterval(() => {
  if (showIdInput.value) {
    loadSeats();
  }
}, 5000);
