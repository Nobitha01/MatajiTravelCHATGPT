import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, WHATSAPP_NUMBER } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (selector) => document.querySelector(selector);
$("#year").textContent = new Date().getFullYear();

const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const fallbackImage = "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=80";

async function loadTrips() {
  const grid = $("#tripGrid");
  const { data, error } = await supabase.from("trips").select("*").eq("published", true).order("sort_order", {ascending:true}).limit(9);
  if (error || !data?.length) {
    grid.innerHTML = ["Hill station escapes","Coastal & city tours","Temple and pilgrimage trips"].map((name,i) => '<article class="experience-card"><span class="card-number">0'+(i+1)+'</span><h3>'+name+'</h3><p>Talk to our team to plan a route that suits your dates and group.</p><a class="card-link" href="#booking">ENQUIRE ↗</a></article>').join("");
    return;
  }
  grid.innerHTML = data.map((trip,i) => '<article class="experience-card"><span class="card-number">0'+(i+1)+'</span><h3>'+escapeHtml(trip.title)+'</h3><p>'+escapeHtml(trip.summary || trip.duration || "A journey planned around you.")+'</p><a class="card-link" href="#booking" data-trip="'+escapeHtml(trip.title)+'">EXPLORE THIS TRIP ↗</a></article>').join("");
  grid.querySelectorAll("[data-trip]").forEach(link => link.addEventListener("click", () => {
    const destination = $("#bookingForm").elements.destination;
    if (!destination.value) destination.value = link.dataset.trip;
  }));
}

async function loadVehicles() {
  const grid = $("#vehicleGrid");
  const { data, error } = await supabase.from("vehicles").select("*").eq("published", true).order("sort_order", {ascending:true}).limit(8);
  if (error || !data?.length) return;
  grid.innerHTML = data.map(vehicle => '<article class="fleet-card"><h3>'+escapeHtml(vehicle.name)+'</h3><p>'+escapeHtml(vehicle.note || "Comfortable travel for your next journey.")+'</p><div class="fleet-meta"><span>'+escapeHtml(vehicle.seats ? vehicle.seats+" seats" : "Ask for capacity")+'</span><span>'+(vehicle.ac ? "Air conditioned" : "Ask about AC")+'</span></div><div class="rate">Rate on enquiry</div></article>').join("");
}

async function loadGallery() {
  const { data } = await supabase.from("photos").select("image,thumb,caption").eq("published", true).order("sort_order", {ascending:true}).limit(8);
  if (!data?.length) return;
  $("#galleryGrid").innerHTML = data.map(photo => '<img src="'+escapeHtml(photo.thumb || photo.image || fallbackImage)+'" alt="'+escapeHtml(photo.caption || "Mataji Travels destination")+'" loading="lazy">').join("");
}

async function loadSettings() {
  const { data } = await supabase.from("settings").select("*").limit(1).maybeSingle();
  if (!data) return;
  const phone = data.phone || " +91 98663 32963";
  document.querySelectorAll(".contact-details a:first-child").forEach(a => { a.textContent = phone; if (data.phone) a.href = "tel:"+String(data.phone).replace(/[^+\d]/g,""); });
  if (data.whatsapp) document.querySelectorAll('a[href*="wa.me"]').forEach(a => a.href = "https://wa.me/"+String(data.whatsapp).replace(/\D/g,""));
}

$("#bookingForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button[type=submit]");
  const status = $("#formStatus");
  const values = Object.fromEntries(new FormData(form).entries());
  if (!values.customer_name.trim() || !values.phone.trim() || !values.pickup.trim() || !values.destination.trim()) {
    status.textContent = "Please complete your name, phone, pickup and destination.";
    return;
  }
  button.disabled = true;
  button.textContent = "Sending enquiry…";
  const record = {...values, passengers: Number(values.passengers || 1), status:"new"};
  const { error } = await supabase.from("enquiries").insert(record);
  const message = [
    "Hello Mataji Travels, I would like to enquire about a trip.",
    "Name: "+values.customer_name,
    "Phone: "+values.phone,
    "Pickup: "+values.pickup,
    "Destination: "+values.destination,
    "Travel date: "+(values.travel_date || "Flexible"),
    "Trip type: "+values.trip_type,
    "Vehicle: "+values.vehicle,
    "Passengers: "+values.passengers,
    "Message: "+(values.message || "Not specified")
  ].join("\n");
  status.textContent = error ? "Opening WhatsApp with your enquiry. If it does not open, please contact us directly." : "Enquiry saved. Opening WhatsApp so you can continue the conversation.";
  window.open("https://wa.me/"+WHATSAPP_NUMBER+"?text="+encodeURIComponent(message), "_blank", "noopener");
  button.disabled = false;
  button.innerHTML = 'Send trip enquiry <span>↗</span>';
  if (!error) form.reset();
});

loadTrips();
loadVehicles();
loadGallery();
loadSettings();
