const mongoose = require('mongoose');
const https = require('https');
const Listing = require('../models/listing');

const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/wanderlust';

async function geocodeAddress(address){
  if(!address) return null;
  const url = 'https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(address) + '&limit=1';
  return new Promise((resolve,reject)=>{
    https.get(url, { headers: { 'User-Agent': 'majorproject-geocoder' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try{
          const json = JSON.parse(data);
          if(Array.isArray(json) && json.length>0){
            const p = json[0];
            resolve({ lat: parseFloat(p.lat), lon: parseFloat(p.lon) });
          } else resolve(null);
        }catch(e){ reject(e); }
      });
    }).on('error', (e) => reject(e));
  });
}

function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

async function main(){
  await mongoose.connect(MONGO_URL);
  console.log('Connected to DB');

  const listings = await Listing.find({ $or: [ { geometry: { $exists: false } }, { 'geometry.coordinates.0': { $exists: false } } ] });
  console.log(`Found ${listings.length} listings without coordinates`);

  let success = 0;
  for(const l of listings){
    const address = l.location || '';
    if(!address){
      console.log(`Skipping listing ${l._id}: no location`);
      continue;
    }
    try{
      const geo = await geocodeAddress(address);
      if(geo){
        l.geometry = { type: 'Point', coordinates: [geo.lon, geo.lat] };
        await l.save();
        console.log(`Saved coords for ${l._id}: ${geo.lat},${geo.lon}`);
        success++;
      } else {
        console.log(`No geocode result for ${l._id} (${address})`);
      }
    }catch(e){
      console.warn(`Geocode failed for ${l._id}:`, e.message || e);
    }
    // be polite to Nominatim
    await sleep(1200);
  }

  console.log(`Done. ${success} listings updated.`);
  process.exit(0);
}

main().catch(err=>{ console.error(err); process.exit(1); });
