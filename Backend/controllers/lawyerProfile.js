import Lawyer from "../model/Lawyer.js";
import LawyerProfile from "../model/LawyerProfile.js";
import jwt from 'jsonwebtoken'

export const authenticateToken = async (req, res, next) => {
  try {
  
    let token = req.cookies.token;
    if (!token && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }
    
    if (!token) {
      return res.status(401).json({ message: "Access denied. No token provided." });
    }
    
 
    const decoded = jwt.verify(token, process.env.KEY);
    
    
    const lawyer = await Lawyer.findOne({ 
      email: decoded.email,
    }).select('-password'); 
    
    if (!lawyer) {
      return res.status(401).json({ message: "Invalid token. User not found." });
    }
    
    
    req.user = lawyer;
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(403).json({ message: "Invalid or expired token." });
  }
};

export async function handleCreateProfile(req, res){
    try {
        const {
            fullName,
            phoneNumber,
            licenseNumber,
            YearsOfExperience,
            currentWorkingLocation,
            minPriceInETB,
            maxPriceInETB,
            specializations,
            education,
            bio,
            profileImage
        } = req.body;

        // Validate required fields
        if (!fullName || !phoneNumber || !licenseNumber || !YearsOfExperience ||
            !currentWorkingLocation || !minPriceInETB) {
            return res.status(400).json({
                message: "Missing required fields",
                required: ["fullName", "phoneNumber", "licenseNumber", "YearsOfExperience", "currentWorkingLocation", "minPriceInETB"]
            });
        }

        // Handle profile image - use default if not provided or invalid
        let finalProfileImage = "";
        if (profileImage && typeof profileImage === 'string' && profileImage !== "included") {
            // If it's a base64 image or external URL, store as is
            if (profileImage.startsWith('data:') || profileImage.startsWith('http')) {
                finalProfileImage = profileImage;
            } else {
                // If it's a filename, construct the full path
                finalProfileImage = profileImage;
            }
        }

        const newLawyerProfile = new LawyerProfile({
            lawyer: req.user._id,
            fullName,
            phoneNumber,
            licenseNumber,
            YearsOfExperience: YearsOfExperience.toString(),
            currentWorkingLocation,
            minPriceInETB: minPriceInETB.toString(),
            profileImage: finalProfileImage,
        });

        // Add optional fields if they exist in the schema
        if (maxPriceInETB !== undefined) {
            newLawyerProfile.maxPriceInETB = maxPriceInETB.toString();
        }
        if (specializations) {
            newLawyerProfile.specializations = specializations;
        }
        if (education) {
            newLawyerProfile.education = education;
        }
        if (bio) {
            newLawyerProfile.bio = bio;
        }

        await newLawyerProfile.save();
        console.log("Profile Created");


        res.status(201).json({
            message: "Profile created successfully",
            profile: newLawyerProfile
        });

    } catch (error) {
        console.error("Error creating profile:", error);
        res.status(500).json({
            message: "Error creating profile",
            error: error.message
        });
    }
}

export async function getProfileById(req, res) {
    try {
        const lawyerId = req.params.id || req.query.lawyerId;
        console.log("Getting lawyer profile by ID:", lawyerId);

        if (!lawyerId) {
            console.log("No lawyer ID provided");
            return res.status(400).json({ message: "Lawyer ID is required" });
        }

        const lawyerProfile = await LawyerProfile.findOne({lawyer: lawyerId})
            .populate('lawyer', 'firstName middleName lastName email');

        if(!lawyerProfile){
           console.log("Profile Not Found for lawyer ID:", lawyerId);
           return res.status(404).json({ message: "Lawyer profile not found" });
        }

        // Transform the data to include fullName from the populated lawyer
        const profileObj = lawyerProfile.toObject();
        if (lawyerProfile.lawyer) {
            profileObj.fullName = `${lawyerProfile.lawyer.firstName || ''} ${lawyerProfile.lawyer.middleName || ''} ${lawyerProfile.lawyer.lastName || ''}`.trim();
            // Remove the populated lawyer object to keep the response clean
            delete profileObj.lawyer;
        }

        // Ensure profile image URL is properly formatted
        if (profileObj.profileImage) {
            if (profileObj.profileImage.startsWith('http') || profileObj.profileImage.startsWith('data:')) {
                // Already a full URL or base64, keep as is
            } else if (profileObj.profileImage !== "uploaded" && profileObj.profileImage !== "included") {
                // If it's a relative path, construct the full URL
                profileObj.profileImage = `http://192.168.8.100:5001/uploads/${profileObj.profileImage}`;
            } else {
                // Remove invalid values
                profileObj.profileImage = null;
            }
        }

        console.log("Profile fetched successfully for lawyer:", profileObj.fullName);
        return res.status(200).json(profileObj);
    } catch (error) {
        console.error("Error fetching profile by ID:", error);
        return res.status(500).json({ message: "Server error while fetching profile" });
    }
}



export async function getProfile(req, res) {

      try {
        const lawyerProfiles = await LawyerProfile.find()
          .populate('lawyer', 'firstName middleName lastName email')
          .sort({createdAt: -1});

        // Transform the data to include fullName from the populated lawyer
        const transformedProfiles = lawyerProfiles.map(profile => {
          const profileObj = profile.toObject();
          if (profile.lawyer) {
            profileObj.fullName = `${profile.lawyer.firstName || ''} ${profile.lawyer.middleName || ''} ${profile.lawyer.lastName || ''}`.trim();
            // Remove the populated lawyer object to keep the response clean
            delete profileObj.lawyer;
          }

          // Ensure profile image URL is properly formatted
          if (profileObj.profileImage) {
            if (profileObj.profileImage.startsWith('http') || profileObj.profileImage.startsWith('data:')) {
              // Already a full URL or base64, keep as is
            } else if (profileObj.profileImage !== "uploaded" && profileObj.profileImage !== "included") {
              // If it's a relative path, construct the full URL
              profileObj.profileImage = `http://192.168.8.100:5001/uploads/${profileObj.profileImage}`;
            } else {
              // Remove invalid values
              profileObj.profileImage = null;
            }
          }

          return profileObj;
        });

        res.status(200).json(transformedProfiles);
      } catch (error) {
            console.error("Error in fetching profile", error)
            res.status(500).json({message: "Internal Server Error"})
      }

}




export async function updateProfile  (req, res) {
  try {
    const {
      fullName,
      phoneNumber,
      licenseNumber,
      YearsOfExperience,
      currentWorkingLocation,
      minPriceInETB,
      maxPriceInETB,
      specializations,
      education,
      bio,
      profileImage
    } = req.body;

    let lawyerProfile = await LawyerProfile.findOne({ lawyer: req.user._id });

    if (!lawyerProfile) {
      return res.status(404).json({ message: 'Lawyer profile not found' });
    }

    if (lawyerProfile.lawyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied. You can only update your own profile' });
    }

    // Update required fields
    if (fullName !== undefined) lawyerProfile.fullName = fullName;
    if (phoneNumber !== undefined) lawyerProfile.phoneNumber = phoneNumber;
    if (licenseNumber !== undefined) lawyerProfile.licenseNumber = licenseNumber;
    if (YearsOfExperience !== undefined) lawyerProfile.YearsOfExperience = YearsOfExperience.toString();
    if (currentWorkingLocation !== undefined) lawyerProfile.currentWorkingLocation = currentWorkingLocation;
    if (minPriceInETB !== undefined) lawyerProfile.minPriceInETB = minPriceInETB.toString();

    // Update optional fields
    if (maxPriceInETB !== undefined) lawyerProfile.maxPriceInETB = maxPriceInETB.toString();
    if (specializations !== undefined) lawyerProfile.specializations = specializations;
    if (education !== undefined) lawyerProfile.education = education;
    if (bio !== undefined) lawyerProfile.bio = bio;

    // Handle profile image
    if (profileImage !== undefined && profileImage !== "included") {
      lawyerProfile.profileImage = profileImage;
    }

    const updatedProfile = await lawyerProfile.save();

    res.status(200).json({
      message: 'Profile updated successfully',
      profile: updatedProfile
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};