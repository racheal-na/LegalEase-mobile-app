import mongoose from "mongoose";

const caseSchema = mongoose.Schema(
  {
    caseTitle: {
      type: String,
      required: true,
    },
    caseDiscription: {
      type: String,
      required: true,
    },
    caseType: {
      type: String,
      required: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lawyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lawyer",
      required: true,
    },
    appointmentTime: {
      type: String, // Changed to String to accept time strings or ObjectIds
      required: false, // Made optional
    },
    caseFile:{
      type: [Object], // Changed to array of objects to store multiple documents
      required: false, // Made optional
      default: [], // Default to empty array
    }
  },
  { timestamps: true }
);

const Case = mongoose.model("Case", caseSchema);

export default Case;