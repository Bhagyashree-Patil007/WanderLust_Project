const mongoose=require("mongoose");
const Schema=mongoose.Schema;
const passportlocalMongoose=require("passport-local-mongoose");
// Some environments return a module namespace object with a `default` property.
// Use the function export if available, otherwise fall back to the required value.
const passportLocalMongoosePlugin = passportlocalMongoose && passportlocalMongoose.default ? passportlocalMongoose.default : passportlocalMongoose;

const userSchema=new Schema({
    email:{
        type:String,
        required:true,
    },
});

userSchema.plugin(passportLocalMongoosePlugin);
module.exports=mongoose.model("User",userSchema);