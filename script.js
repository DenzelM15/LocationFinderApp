// Initialize map
const map = L.map("map").setView([0, 0], 2);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap contributors"
}).addTo(map);

let marker, routeLayer;
let destinationCoords = null;
let mode = "search"; // "search" or "directions"

// Geocode function
async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.length > 0) {
    return [parseFloat(data[0].lat), parseFloat(data[0].lon), data[0].display_name];
  }
  return null;
}

// Handle button click
async function handleAction() {
  if (mode === "search") {
    await searchDestination();
  } else {
    await getDirections();
  }
}

// Step 1: Search destination
async function searchDestination() {
  const toInput = document.getElementById("toInput").value;
  if (!toInput) {
    alert("Please enter a destination");
    return;
  }

  const result = await geocode(toInput);
  if (!result) {
    alert("Destination not found");
    return;
  }

  const [lat, lon, name] = result;
  destinationCoords = [lat, lon];

  // Place marker
  if (marker) marker.setLatLng(destinationCoords);
  else marker = L.marker(destinationCoords).addTo(map);

  marker.bindPopup(`<b>${name}</b>`).openPopup();
  map.setView(destinationCoords, 13);

  // Reveal departure input + switch button
  document.getElementById("fromInput").style.display = "block";
  document.getElementById("actionBtn").innerText = "Get Directions";
  mode = "directions";
}

// Step 2: Get directions
async function getDirections() {
  const fromInput = document.getElementById("fromInput").value;

  let fromCoords;
  if (fromInput) {
    const result = await geocode(fromInput);
    if (!result) {
      alert("Departure not found");
      return;
    }
    fromCoords = [result[0], result[1]];
  } else {
    // Use current location
    fromCoords = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        pos => resolve([pos.coords.latitude, pos.coords.longitude]),
        err => reject(err)
      );
    });
  }

  if (!destinationCoords) {
    alert("No destination set");
    return;
  }

  // Call OpenRouteService Directions API
  const apiKey = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjRjZjFlNmUwNzRjMjRkMTI4YzdjODg2NWY5NTNlYjQyIiwiaCI6Im11cm11cjY0In0="; 
  const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${fromCoords[1]},${fromCoords[0]}&end=${destinationCoords[1]},${destinationCoords[0]}`;

  const res = await fetch(url);
  const json = await res.json();

  if (routeLayer) map.removeLayer(routeLayer);

  const coords = json.features[0].geometry.coordinates.map(c => [c[1], c[0]]);
  routeLayer = L.polyline(coords, { color: "blue", weight: 5 }).addTo(map);

  map.fitBounds(routeLayer.getBounds());
}
