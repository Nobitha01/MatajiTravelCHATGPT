import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = selector => document.querySelector(selector);
const loginPanel = $("#loginPanel"), dashboard = $("#dashboard");
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const status = (selector,message) => { $(selector).textContent = message; };

async function showSession(session) {
  if (!session) { loginPanel.hidden = false; dashboard.hidden = true; return; }
  // The database Row Level Security policies are the authority for admin access.
  // Only approved admin emails can read/manage protected records; never trust this UI check alone.
  loginPanel.hidden = true; dashboard.hidden = false; $("#adminEmail").textContent = session.user.email;
  await Promise.all([loadTrips(),loadVehicles(),loadPhotos(),loadEnquiries()]);
}

$("#loginForm").addEventListener("submit",async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  status("#loginStatus","Signing in…");
  const {data,error} = await supabase.auth.signInWithPassword({email:values.email,password:values.password});
  if(error){status("#loginStatus",error.message);return;}
  await showSession(data.session);
});
$("#logoutButton").addEventListener("click",async()=>{await supabase.auth.signOut();await showSession(null);});

async function loadTrips(){
  const {data,error}=await supabase.from("trips").select("*").order("sort_order");
  $("#tripsAdmin").innerHTML=error?"Could not load trips.":'<table class="admin-table"><thead><tr><th>Trip</th><th>Published</th><th>Action</th></tr></thead><tbody>'+(data||[]).map(x=>'<tr><td>'+esc(x.title)+'</td><td>'+ (x.published?"Yes":"No")+'</td><td><button data-edit-trip="'+esc(x.id)+'">Edit</button></td></tr>').join("")+'</tbody></table>';
  $("#tripsAdmin").querySelectorAll("[data-edit-trip]").forEach(button=>button.addEventListener("click",()=>{const x=data.find(row=>String(row.id)===button.dataset.editTrip);const f=$("#tripForm");["id","title","summary","duration","places","price","image"].forEach(k=>f.elements[k].value=x[k]??"");f.elements.published.checked=!!x.published;f.scrollIntoView({behavior:"smooth"});}));
}
$("#tripForm").addEventListener("submit",async event=>{
  event.preventDefault();const f=event.currentTarget;const v=Object.fromEntries(new FormData(f).entries());
  const row={title:v.title,summary:v.summary||null,duration:v.duration||null,places:v.places||null,price:v.price||null,image:v.image||null,published:f.elements.published.checked};
  const result=v.id?await supabase.from("trips").update(row).eq("id",v.id):await supabase.from("trips").insert(row);
  if(result.error){alert(result.error.message);return;}f.reset();await loadTrips();
});
async function loadVehicles(){
 const {data,error}=await supabase.from("vehicles").select("*").order("sort_order");
 $("#vehiclesAdmin").innerHTML=error?"Could not load vehicles.":'<table class="admin-table"><tbody>'+(data||[]).map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+ (x.published?"Published":"Hidden")+'</td></tr>').join("")+'</tbody></table>';
}
$("#vehicleForm").addEventListener("submit",async event=>{
 event.preventDefault();const f=event.currentTarget;const v=Object.fromEntries(new FormData(f).entries());
 const {error}=await supabase.from("vehicles").insert({name:v.name,seats:v.seats?Number(v.seats):null,note:v.note||null,rate_per_km:v.rate_per_km?Number(v.rate_per_km):null,ac:f.elements.ac.checked,published:f.elements.published.checked});
 if(error){alert(error.message);return;}f.reset();await loadVehicles();
});
async function loadPhotos(){
 const {data,error}=await supabase.from("photos").select("*").order("sort_order");
 $("#photosAdmin").innerHTML=error?"Could not load photos.":'<div class="admin-actions">'+(data||[]).map(x=>'<span>'+esc(x.caption||"Gallery image")+'</span>').join(" · ")+'</div>';
}
$("#photoForm").addEventListener("submit",async event=>{
 event.preventDefault();const f=event.currentTarget;const file=f.elements.photo.files[0];if(!file)return;
 const safeName=Date.now()+"-"+file.name.toLowerCase().replace(/[^a-z0-9.-]/g,"-");
 const {error:uploadError}=await supabase.storage.from("media").upload(safeName,file,{upsert:false,contentType:file.type});
 if(uploadError){alert(uploadError.message);return;}
 const {data}=supabase.storage.from("media").getPublicUrl(safeName);
 const {error}=await supabase.from("photos").insert({image:data.publicUrl,thumb:data.publicUrl,caption:f.elements.caption.value,published:true});
 if(error){alert(error.message);return;}f.reset();await loadPhotos();
});
async function loadEnquiries(){
 const {data,error}=await supabase.from("enquiries").select("id,customer_name,phone,pickup,destination,travel_date,status,created_at").order("created_at",{ascending:false}).limit(50);
 $("#enquiriesAdmin").innerHTML=error?"Could not load enquiries. Check admin access and RLS.":'<table class="admin-table"><thead><tr><th>Customer</th><th>Route</th><th>Date</th><th>Status</th></tr></thead><tbody>'+(data||[]).map(x=>'<tr><td>'+esc(x.customer_name)+'<br>'+esc(x.phone)+'</td><td>'+esc(x.pickup)+' → '+esc(x.destination)+'</td><td>'+esc(x.travel_date||"Flexible")+'</td><td>'+esc(x.status)+'</td></tr>').join("")+'</tbody></table>';
}
supabase.auth.getSession().then(({data})=>showSession(data.session));
supabase.auth.onAuthStateChange((_event,session)=>{if(!session){loginPanel.hidden=false;dashboard.hidden=true;}});
