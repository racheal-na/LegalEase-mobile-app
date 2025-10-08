import User from "../model/User.js";
import Case from "../model/Case.js";
import Lawyer from "../model/Lawyer.js";
import LawyerProfile from "../model/LawyerProfile.js";
import Notification from "../model/Notification.js";
import jwt from 'jsonwebtoken'
import AvailableDates from "../model/LawyerAvailableDates.js";
export const authenticateLawyerToken = async (req, res, next) => {
  try {

    let token = req.cookies.token;
    if (!token && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      return res.status(401).json({status: false, message: "Access denied. No token provided." });
    }


    const decoded = jwt.verify(token, process.env.KEY);
    console.log("Decoded JWT token:", decoded);
    console.log("Current Lawyer Id from token:", decoded.id);
    console.log("Token contains:", Object.keys(decoded));

    const lawyer = await Lawyer.findOne({
      _id: decoded.id,
    }).select('-password');

    if (!lawyer) {
      return res.status(401).json({status: false, message: "Invalid token. User not found." });
    }


    req.user = lawyer;
    next();
  } catch (error) {

    console.error("Token verification error:", error);
    return res.status(403).json({ message: "Invalid or expired token." });
  }
};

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
      return res.status(401).json({status: false, message: "Access denied. No token provided." });
    }
    
 
    const decoded = jwt.verify(token, process.env.KEY);
    const user = await User.findOne({ 
      email: decoded.email,
    }).select('-password'); 
    
    if (!user) {
      return res.status(401).json({status: false, message: "Invalid token. User not found." });
    }
    
    
    req.user = user;
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(403).json({ message: "Invalid or expired token." });
  }
};



export async function createCase(req, res) {
  try {
    const { caseTitle, caseDiscription, caseType, lawyerId, appointmentTime, caseFile } = req.body;

    // Make appointmentTime optional - only require the basic fields
    if (!caseTitle || !caseDiscription || !caseType || !lawyerId) {
      return res.status(400).json({ status: false, message: "Case title, description, type, and lawyer are required" });
    }

    const clientId = req.user._id;
    console.log("Creating case with:");
    console.log("- Client ID:", clientId);
    console.log("- Lawyer ID:", lawyerId);
    console.log("- Case Title:", caseTitle);
    console.log("- Case File received:", caseFile);
    console.log("- Case File type:", typeof caseFile);
    console.log("- Case File is array:", Array.isArray(caseFile));
    console.log("- Case File length:", caseFile ? (Array.isArray(caseFile) ? caseFile.length : 'N/A') : 'null/undefined');

    // Verify lawyer exists - check both Lawyer and LawyerProfile collections
    let lawyerExists = await Lawyer.findById(lawyerId);
    let actualLawyerId = lawyerId;

    console.log("- Checking if lawyerId is a direct Lawyer ID:", !!lawyerExists);

    if (!lawyerExists) {
      console.log("- Lawyer not found as direct ID, checking LawyerProfile...");
      // Check if it's a LawyerProfile ID
      const lawyerProfile = await LawyerProfile.findById(lawyerId);
      console.log("- LawyerProfile found:", !!lawyerProfile);
      if (lawyerProfile) {
        console.log("- LawyerProfile lawyer field:", lawyerProfile.lawyer);
        console.log("- LawyerProfile data:", {
          _id: lawyerProfile._id,
          fullName: lawyerProfile.fullName,
          lawyer: lawyerProfile.lawyer
        });
        if (lawyerProfile.lawyer) {
          actualLawyerId = lawyerProfile.lawyer;
          lawyerExists = await Lawyer.findById(actualLawyerId);
          console.log("- Found lawyer through LawyerProfile:", !!lawyerExists);
          console.log("- Actual lawyer ID:", actualLawyerId);
          if (lawyerExists) {
            console.log("- Lawyer details:", {
              _id: lawyerExists._id,
              firstName: lawyerExists.firstName,
              lastName: lawyerExists.lastName,
              email: lawyerExists.email
            });
          }
        } else {
          console.log("- LawyerProfile exists but has no lawyer field");
        }
      } else {
        console.log("- No LawyerProfile found with this ID");
      }
    }

    console.log("- Lawyer exists in DB:", !!lawyerExists);
    if (!lawyerExists) {
      console.log("- ERROR: Lawyer not found in database!");
      console.log("- RETURNING ERROR RESPONSE NOW");
      return res.status(404).json({ status: false, message: "Lawyer not found. Please select a valid lawyer." });
    }

    console.log("- Lawyer name:", lawyerExists.firstName, lawyerExists.lastName);
    console.log("- Using lawyer ID:", actualLawyerId);

    // If appointmentTime is provided, validate it exists
    let validatedAppointmentTime = null;
    if (appointmentTime) {
      // Check if it's a valid ObjectId from AvailableDates
      if (appointmentTime.match(/^[0-9a-fA-F]{24}$/)) {
        const availableTime = await AvailableDates.findById(appointmentTime);
        if (availableTime) {
          validatedAppointmentTime = appointmentTime;
        }
      }
      // If it's not a valid ObjectId, we'll store it as a string for manual scheduling
      else if (typeof appointmentTime === 'string' && appointmentTime.trim()) {
        validatedAppointmentTime = appointmentTime;
      }
    }

    const newCase = new Case({
      caseTitle,
      caseDiscription,
      caseType,
      client: clientId,
      lawyer: actualLawyerId, // Use the correct lawyer ID
      appointmentTime: validatedAppointmentTime,
      caseFile: caseFile || [] // Ensure caseFile is always an array
    });

    await newCase.save();

    console.log("Case saved successfully:");
    console.log("- Saved case ID:", newCase._id);
    console.log("- Saved lawyer ID:", newCase.lawyer);
    console.log("- Saved caseFile:", newCase.caseFile);

    // Create notification for the lawyer
    try {
      const notification = new Notification({
        lawyerId: actualLawyerId,
        caseId: newCase._id,
        title: "New Case Assigned",
        message: `You have been assigned a new case: ${caseTitle}`,
        type: "new_case",
        isRead: false
      });

      await notification.save();
      console.log("📢 Notification created for lawyer:", notification._id);
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError);
      // Don't fail the case creation if notification fails
    }

    return res.status(201).json({
      status: true,
      message: "Case created successfully",
      case: newCase,
    });
  } catch (error) {
    console.error("Error creating case:", error);
    return res.status(500).json({ status: false, message: "Server error while creating case" });
  }
}



export async function getUserCase(req, res) {
  try {
    const clientId = req.user ? req.user._id : "507f1f77bcf86cd799439011"; // Test client ID

    const cases = await Case.find({ client: clientId })
      .populate({
        path: "lawyer",
        select: "firstName lastName _id",
        model: "Lawyer"
      })
      .populate("client", "firstName lastName email")
      .populate('appointmentTime')
      .sort({ createdAt: -1 });

    // For cases where lawyer population failed, try to get lawyer info from LawyerProfile
    for (let caseItem of cases) {
      if (!caseItem.lawyer) {
        // Try to find the lawyer profile for this lawyer ID
        const lawyerProfile = await LawyerProfile.findOne({ lawyer: caseItem.lawyer });
        if (lawyerProfile) {
          // Get the actual lawyer data
          const lawyerData = await Lawyer.findById(caseItem.lawyer);
          if (lawyerData) {
            caseItem.lawyer = {
              _id: lawyerData._id,
              fullName: `${lawyerData.firstName} ${lawyerData.lastName}`.trim()
            };
          }
        }
      } else if (caseItem.lawyer && !caseItem.lawyer.fullName && caseItem.lawyer.firstName) {
        // If we have lawyer but no fullName, construct it
        caseItem.lawyer.fullName = `${caseItem.lawyer.firstName} ${caseItem.lawyer.lastName || ''}`.trim();
      }
    }

    console.log(`📋 Found ${cases.length} cases for user ${clientId}`);
    if (cases.length > 0) {
      console.log("📎 Sample case documents:", cases[0].caseFile);
      console.log("📎 Case file type:", typeof cases[0].caseFile);
      console.log("📎 Case file is array:", Array.isArray(cases[0].caseFile));
      console.log("📎 Lawyer data:", cases[0].lawyer);
      console.log("📎 Lawyer ID:", cases[0].lawyer?._id);
      console.log("📎 Raw lawyer field:", cases[0].lawyer);
      console.log("📎 Case lawyer field type:", typeof cases[0].lawyer);
    }

    if (!cases || cases.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No cases found for this user",
      });
    }

    return res.status(200).json({
      status: true,
      cases,
    });
  } catch (error) {
    console.error("Error fetching cases:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while fetching cases",
    });
  }
}


export async function getLawyerCase(req, res) {
  try {
    console.log("🔍 Getting Lawyer Cases")
    const lawyerId = req.user._id;
    console.log("👤 Lawyer ID from token:", lawyerId);

    const cases = await Case.find({ lawyer: lawyerId })
      .populate("client", "firstName middleName phoneNumber email phoneNumber")
      .populate("lawyer", "fullName email")
      .populate('appointmentTime')
      .sort({ createdAt: -1 });

    console.log(`📊 Found ${cases.length} cases for lawyer ${lawyerId}`);

    if (cases.length > 0) {
      console.log("📋 Sample case data:", {
        id: cases[0]._id,
        title: cases[0].caseTitle,
        client: cases[0].client,
        status: cases[0].status,
        createdAt: cases[0].createdAt
      });
    } else {
      console.log("⚠️ No cases found for this lawyer");
    }

    // Also check if there are any cases at all
    const allCases = await Case.find({}).limit(5);
    console.log(`📈 Total cases in database: ${allCases.length}`);
    if (allCases.length > 0) {
      console.log("🔍 Sample case from DB:", {
        id: allCases[0]._id,
        lawyer: allCases[0].lawyer,
        title: allCases[0].caseTitle,
        client: allCases[0].client
      });
    }

    // Ensure we always return an array
    const casesToReturn = cases || [];

    console.log(`📤 Returning ${casesToReturn.length} cases to mobile app`);

    return res.status(200).json({
      status: true,
      cases: casesToReturn,
      count: casesToReturn.length
    });

  } catch (error) {
    console.error("❌ Error fetching lawyer cases:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while fetching lawyer cases",
    });
  }
}


export async function getLawyerStats(req, res) {
  try {
    console.log("Getting Lawyer Stats");
    const lawyerId = req.user._id; 


    const casesCount = await Case.countDocuments({ lawyer: lawyerId });
    

    const clientsCount = casesCount;

    return res.status(200).json({
      status: true,
      stats: {
        cases: casesCount,
        clients: clientsCount
      }
    });

  } catch (error) {
    console.error("Error fetching lawyer stats:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while fetching lawyer stats",
    });
  }
}



export async function verifyClient(req, res) {
  console.log('Authentications');
  return res.json({status: true});

}

// Notification functions
export async function getLawyerNotifications(req, res) {
  try {
    const lawyerId = req.user._id;

    const notifications = await Notification.find({ lawyerId })
      .populate('caseId', 'caseTitle caseType')
      .sort({ createdAt: -1 });

    console.log(`🔔 Found ${notifications.length} notifications for lawyer ${lawyerId}`);

    return res.status(200).json({
      status: true,
      notifications,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while fetching notifications",
    });
  }
}

export async function markNotificationAsRead(req, res) {
  try {
    const { notificationId } = req.params;
    const lawyerId = req.user._id;

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, lawyerId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        status: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while updating notification",
    });
  }
}

export async function getUnreadNotificationCount(req, res) {
  try {
    const lawyerId = req.user._id;

    const count = await Notification.countDocuments({
      lawyerId,
      isRead: false
    });

    return res.status(200).json({
      status: true,
      unreadCount: count,
    });
  } catch (error) {
    console.error("Error fetching unread notification count:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while fetching notification count",
    });
  }
}