const listing=require("../models/listing.js");
const https = require('https');

// Simple server-side geocode using Nominatim (OpenStreetMap)
async function geocodeAddress(address){
    if(!address) return null;
    const url = 'https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(address) + '&limit=1';
    return new Promise((resolve,reject)=>{
        https.get(url, { headers: { 'User-Agent': 'majorproject-example' } }, (res) => {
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

module.exports.index = async (req,res)=>{
    const alllistings=await listing.find({});
    res.render("listings/index",{alllistings});
    }

module.exports.renderNewForm = (req,res)=>{
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req,res)=>{
    let {id}=req.params;
    const Listing=await listing.findById(id).populate({path:"reviews",populate:{path:"author",},}).populate("owner");
    if(!Listing){
        req.flash("error","Listing not found!");
        return res.redirect("/listings");
    }
    console.log(Listing);
    res.render("listings/show.ejs",{Listing});
};

module.exports.createListing = async(req,res,next)=>{
        let url=req.file.path;
        let filename=req.file.filename;
       
        const newlisting=new listing(req.body.listing);
        newlisting.owner=req.user._id;
        newlisting.image={url,filename};
                // geocode address server-side and save geometry
                try{
                    const address = (req.body.listing.location || '');
                    const geo = await geocodeAddress(address);
                    if(geo){
                        newlisting.geometry = { type: 'Point', coordinates: [geo.lon, geo.lat] };
                    }
                }catch(e){ console.warn('Geocode failed', e); }
        await newlisting.save();
        req.flash("success","New listing created!");
        res.redirect("/listings");
}

module.exports.renderEditForm =async(req,res)=>{
    let {id}=req.params;
    const Listing=await listing.findById(id);
    if(!Listing){
        req.flash("error","Listing  you requested for does not exits!");
        res.redirect("/listings");
        //throw new ExpressError(404,"Listing not found!");
    }

    let originalImageUrl=Listing.image.url;
    originalImageUrl=originalImageUrl.replace("/upload","/upload/w_250");
    res.render("listings/edit.ejs",{Listing,originalImageUrl});
};

module.exports.updateListing = async (req,res)=>{
    let {id}=req.params;
    let Listing=await listing.findByIdAndUpdate(id,{...req.body.listing});

    if( typeof req.file !== "undefined"){
    let url=req.file.path;
    let filename=req.file.filename;
    Listing.image={url,filename};
    await Listing.save();
   }
     // update geometry if location/country changed
     try{
         const address = (req.body.listing.location || '');
         const geo = await geocodeAddress(address);
         if(geo){
             Listing.geometry = { type: 'Point', coordinates: [geo.lon, geo.lat] };
             await Listing.save();
         }
     }catch(e){ console.warn('Geocode failed', e); }

    req.flash("success","listing updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req,res)=>{
    let {id}=req.params;
    let deletedListing=await listing.findByIdAndDelete(id);
    // if(!deletedListing){
    //     throw new ExpressError(404,"Listing not found!");
    // }
    console.log(deletedListing);
    req.flash("success"," listing deleted!");
    res.redirect("/listings");
};


