const mongoose=require("mongoose");
const Review = require("./review.js");
const Schema=mongoose.Schema;

const DEFAULT_IMAGE =
  "https://i.pinimg.com/736x/5a/8f/64/5a8f6435dfb1eb718fd387f998d645d8.jpg";

const listingSchema=new Schema({
    title:{
        type:String,
        required:true,
    },
    description:String,
     image: {
    filename: {
      type: String,
      default: "listingimage",
    },
    url: {
      type: String,
      default: DEFAULT_IMAGE,
      set: (v) => (v === "" || v === undefined ? DEFAULT_IMAGE : v),
    },
  },
    price:Number,
    location:String,
    country:String,
    reviews:[
      {
        type:Schema.Types.ObjectId,
        ref:"Review",
      }
    ],
    owner:{
      type:Schema.Types.ObjectId,
      ref:"User",
    },
    geometry: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      }
    }
});

listingSchema.post("findOneAndDelete",async (listing)=>{
    if(listing){
        await Review.deleteMany({
            _id:{
                $in:listing.reviews,
            }
        });
    }
});

const listing=mongoose.model("listing",listingSchema);
module.exports=listing;