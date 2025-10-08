# LegalEase Mobile App

A React Native Expo application that connects to the same backend as the LegalEase web application, allowing clients to find lawyers and manage legal cases on mobile devices.

## 🚀 Features

### Completed Features
- **User Authentication**: Client and lawyer registration/login
- **User Dashboard**: Browse available lawyers with detailed profiles
- **Lawyer Discovery**: Search and view lawyer profiles, ratings, and pricing
- **Navigation**: Bottom tabs for different user types with intuitive navigation
- **Professional UI**: Consistent styling with modern mobile design patterns
- **API Integration**: Full integration with existing LegalEase backend

### Placeholder Features (Ready for Implementation)
- **Case Creation**: Submit legal cases with document uploads
- **Case Management**: View and manage existing cases
- **Lawyer Profile Management**: Complete lawyer profiles with license info
- **Availability Scheduling**: Set and manage lawyer availability
- **Real-time Notifications**: Push notifications for case updates

## 📱 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- Expo CLI: `npm install -g @expo/cli`
- Expo Go app on your mobile device

### Install Dependencies
```bash
cd LegalEaseMobile
npm install
```

### Start the Development Server
```bash
npm start
```

This will start the Expo development server and show a QR code.

### Run on Device/Simulator
- **Mobile Device**: Install Expo Go app and scan the QR code
- **Android Emulator**: Press `a` in the terminal
- **iOS Simulator**: Press `i` in the terminal (macOS only)
- **Web**: Press `w` in the terminal

## 🔧 Backend Connection

### Local Development
The app is configured to connect to your backend at `http://localhost:5001`. 

### Mobile Device Testing
When testing on a physical device, you need to update the API base URL:

1. Open `src/services/api.js`
2. Replace `localhost` with your computer's IP address:
```javascript
const BASE_URL = 'http://YOUR_COMPUTER_IP:5001';
```

To find your IP address:
- **Windows**: `ipconfig` (look for IPv4 Address)
- **macOS/Linux**: `ifconfig` or `ip addr show`

### Ensure Backend is Running
Make sure your LegalEase backend server is running:
```bash
cd ../Backend
npm run dev
```

## 📂 Project Structure

```
src/
├── navigation/
│   └── AppNavigator.js       # Main navigation setup
├── screens/
│   ├── WelcomeScreen.js      # App entry point
│   ├── UserLoginScreen.js    # Client login
│   ├── UserSignupScreen.js   # Client registration
│   ├── LawyerLoginScreen.js  # Lawyer login
│   ├── LawyerSignupScreen.js # Lawyer registration
│   ├── UserDashboardScreen.js # Client dashboard
│   ├── LawyerDetailsScreen.js # Lawyer profile view
│   └── PlaceholderScreens.js # Placeholder components
├── services/
│   └── api.js               # API service layer
└── styles/
    └── GlobalStyles.js      # Global styling
```

## 🎨 Design System

### Colors
- **Primary**: `#4a6580` (Professional blue)
- **Primary Dark**: `#2c3e50` (Lawyer theme)
- **Secondary**: `#f8f9fa` (Light background)
- **Success**: `#28a745`
- **Warning**: `#ffc107`
- **Danger**: `#dc3545`

### Typography
- **Headers**: Bold, professional fonts
- **Body**: Clean, readable text
- **Consistent spacing**: 4px, 8px, 16px, 24px, 32px, 48px

## 🔐 Authentication Flow

### Client Flow
1. Welcome Screen → Select "I'm a Client"
2. Login/Signup → User Dashboard
3. Browse lawyers → View lawyer details → Book consultation

### Lawyer Flow
1. Welcome Screen → Select "I'm a Lawyer"
2. Login/Signup → Lawyer Dashboard
3. Manage profile → Set availability → Handle cases

## 🌐 API Integration

The mobile app uses the same API endpoints as the web application:

### Client Endpoints
- `POST /clientAuth/signup` - Client registration
- `POST /clientAuth/signin` - Client login
- `GET /clientAuth/verifyUser` - Verify client session
- `POST /clientAuth/logout` - Client logout

### Lawyer Endpoints
- `POST /auth/signup` - Lawyer registration
- `POST /auth/signin` - Lawyer login
- `GET /auth/verifyUser` - Verify lawyer session
- `POST /auth/logout` - Lawyer logout

### Profile & Cases
- `GET /lawyerProfile/getProfile` - Get all lawyer profiles
- `POST /cases/createCase` - Create new case
- `GET /cases/getUserCases` - Get user cases
- `GET /cases/getLawyerCases` - Get lawyer cases

## 📱 Testing Checklist

### Before Testing
1. ✅ Backend server is running on port 5001
2. ✅ Database is connected and accessible
3. ✅ Mobile app is connected to correct API base URL

### Test Scenarios
1. **Welcome Screen**: Navigation to login/signup works
2. **Authentication**: 
   - Client signup creates account
   - Client login works with valid credentials
   - Lawyer signup/login functions correctly
3. **Dashboard**: 
   - Lawyers load correctly
   - Navigation between tabs works
   - Lawyer details screen displays information
4. **API Calls**: Check network tab for proper API requests

## 🚀 Production Deployment

### Build for Production
```bash
# Create production build
expo build:android
expo build:ios

# Or using EAS Build (recommended)
npm install -g @expo/eas-cli
eas build --platform all
```

### Environment Configuration
Create environment-specific configurations:
- Development: `http://localhost:5001`
- Staging: `https://your-staging-api.com`
- Production: `https://your-production-api.com`

## 🛠️ Future Enhancements

### High Priority
1. **Complete Case Management**: Full CRUD operations for cases
2. **File Upload**: Document upload for cases
3. **Real-time Chat**: Communication between clients and lawyers
4. **Push Notifications**: Case updates and appointments

### Medium Priority
1. **Search & Filter**: Advanced lawyer search
2. **Reviews & Ratings**: Client feedback system
3. **Payment Integration**: In-app consultation payments
4. **Calendar Integration**: Appointment scheduling

### Low Priority
1. **Offline Support**: Basic offline functionality
2. **Multi-language**: Localization support
3. **Dark Mode**: Theme switching
4. **Analytics**: User behavior tracking

## 💡 Usage Tips

### For Development
- Use Expo Go for rapid development and testing
- Hot reload enables instant updates during development
- Use React Native Debugger for debugging

### For Testing
- Test on both iOS and Android devices
- Verify API calls work correctly
- Check responsive design on different screen sizes

### For Production
- Use EAS Build for production builds
- Set up proper error tracking (Sentry, Bugsnag)
- Configure analytics and crash reporting

## 📞 Support

This mobile app integrates seamlessly with your existing LegalEase backend and database. All user accounts, lawyer profiles, and cases are shared between the web and mobile platforms, providing a unified experience across all devices.

---

**Status**: ✅ Ready for development and testing
**Backend Compatibility**: ✅ Full compatibility with existing LegalEase API
**Database**: ✅ Uses same MongoDB database as web application
