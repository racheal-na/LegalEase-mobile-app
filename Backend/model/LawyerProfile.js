import mongoose from "mongoose";

const LawyerProfileSchema = mongoose.Schema({
    lawyer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lawyer',
        required: true
    },
    fullName: {
        type: String,
        required: true
    },
    phoneNumber:{
        type: String,
        required: true
    },
    licenseNumber: {
        type: String,
        required: true,
    },
    YearsOfExperience:{
        type: String,
        required: true,
    },
    currentWorkingLocation:{
        type: String,
        required: true,
    },
    minPriceInETB:{
        type: String,
        required: true,
    },
    maxPriceInETB:{
        type: String,
        required: false,
    },
    specializations:{
        type: String,
        required: false,
    },
    education:{
        type: String,
        required: false,
    },
    bio:{
        type: String,
        required: false,
    },
    profileImage:{
        type: String,
        required: false,
        default: ""
    }
},
{timestamps: true}
);

const LawyerProfile = mongoose.model('LawyerProfile', LawyerProfileSchema);

export default LawyerProfile;