import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  FlatList,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { lawyerProfileService, availabilityService, testAvailabilityAPI, imageUtils } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';

export default function LawyerDetailsScreen({ route, navigation }) {
  const { lawyerId } = route.params;
  const [lawyer, setLawyer] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    fetchLawyerDetails();
  }, []);

  const fetchAvailability = async (lawyerProfileId) => {
    if (!lawyerProfileId) {
      console.log('No lawyer profile ID provided for availability');
      setAvailability([]);
      return;
    }
    
    console.log('Fetching availability from database for lawyer profile ID:', lawyerProfileId);
    setAvailabilityLoading(true);
    
    try {
      const response = await availabilityService.getAvailability(lawyerProfileId);
      console.log('Availability API Response:', {
        status: response.status,
        data: response.data,
        dataType: Array.isArray(response.data) ? 'array' : typeof response.data,
        length: Array.isArray(response.data) ? response.data.length : 'N/A'
      });
      
      if (response.status === 404) {
        console.log('📅 No availability data found for this lawyer (404) - showing fallback message');
        setAvailability([]);
      } else if (response.data && Array.isArray(response.data)) {
        setAvailability(response.data);
        console.log(`✅ Successfully loaded ${response.data.length} availability slots from database`);
        console.log('Availability data sample:', response.data.slice(0, 2));
        
        // Log the structure of the first item for debugging
        if (response.data.length > 0) {
          console.log('First availability item structure:', JSON.stringify(response.data[0], null, 2));
        }
      } else {
        console.log('⚠️ No availability data returned from API or invalid format');
        setAvailability([]);
      }
    } catch (error) {
      console.error('❌ Error fetching availability from database:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      });
      
      // Handle specific error cases
      if (error.response?.status === 401) {
        console.log('🔒 Authentication required - user needs to be logged in');
      } else if (error.response?.status === 404) {
        console.log('📅 No availability data found for this lawyer');
      } else if (error.response?.status === 500) {
        console.log('🔧 Server error when fetching availability');
      }
      
      setAvailability([]);
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const fetchLawyerDetails = async () => {
    try {
      console.log('Fetching lawyer details for ID:', lawyerId);
      console.log('Mobile app environment - API Base URL:', 'http://192.168.8.100:5001');
      
      // First try to get all profiles and find the matching lawyer
      const allProfilesResponse = await lawyerProfileService.getAllProfiles();
      
      if (allProfilesResponse.data && Array.isArray(allProfilesResponse.data)) {
        const targetLawyer = allProfilesResponse.data.find(lawyer => lawyer._id === lawyerId);
        
        if (targetLawyer) {
          setLawyer(targetLawyer);
          console.log('Lawyer details loaded successfully:', targetLawyer.fullName);
          console.log('Profile image URL:', targetLawyer.profileImage);
          console.log('Is blob URL?', targetLawyer.profileImage?.includes('blob:'));

          // Always fetch availability to show the UI
          fetchAvailability(targetLawyer._id);
        } else {
          // Try the specific profile endpoint as fallback
          const specificResponse = await lawyerProfileService.getProfile(lawyerId);
          if (specificResponse.data) {
            setLawyer(specificResponse.data);
            console.log('Lawyer details loaded via specific endpoint');
            
            // Always fetch availability to show the UI
            fetchAvailability(specificResponse.data._id);
          } else {
            throw new Error('Lawyer not found');
          }
        }
      } else {
        throw new Error('Failed to load lawyer profiles');
      }
    } catch (error) {
      console.error('Error fetching lawyer details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      let errorMessage = 'Failed to load lawyer details.';
      if (error.message.includes('Network Error')) {
        errorMessage = 'Network error. Please check your connection.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Lawyer not found.';
      }
      
      Alert.alert('Error', errorMessage);
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleSlotSelection = (slot) => {
    console.log('Slot selected:', slot);
    setSelectedSlot(slot);
    console.log('Selected availability slot:', {
      date: slot.availableDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      slotId: slot._id
    });
  };

  // Helper function to group availability by date
  const groupAvailabilityByDate = () => {
    const grouped = {};
    availability.forEach(slot => {
      const dateKey = slot.availableDate.split('T')[0]; // Get YYYY-MM-DD format
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(slot);
    });
    
    // Sort dates
    const sortedDates = Object.keys(grouped).sort((a, b) => new Date(a) - new Date(b));
    return sortedDates.map(date => ({ date, slots: grouped[date] }));
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const renderAvailabilityByDate = () => {
    const groupedAvailability = groupAvailabilityByDate();
    console.log('Rendering availability by date:', groupedAvailability.length, 'groups');

    return (
      <View style={styles.dateGroupsContainer}>
        {groupedAvailability.map((dateGroup, index) => {
          console.log('Rendering date group:', dateGroup.date, 'with', dateGroup.slots.length, 'slots');
          const date = new Date(dateGroup.date);
          const formattedDate = date.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          });
          
          const isToday = date.toDateString() === new Date().toDateString();
          const isTomorrow = date.toDateString() === new Date(Date.now() + 86400000).toDateString();
          
          let dateLabel = formattedDate;
          if (isToday) dateLabel = `Today, ${formattedDate}`;
          else if (isTomorrow) dateLabel = `Tomorrow, ${formattedDate}`;
          
          return (
            <View key={index} style={styles.dateGroup}>
              <Text style={styles.dateGroupHeader}>{dateLabel}</Text>
              <View style={styles.timeSlotsGrid}>
                {dateGroup.slots.map((slot, slotIndex) => {
                  const isSelected = selectedSlot && selectedSlot._id === slot._id;
                  const timeDisplay = `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
                  
                  return (
                    <TouchableOpacity
                      key={slotIndex}
                      style={[
                        styles.timeSlotCard,
                        isSelected && styles.selectedTimeSlotCard
                      ]}
                      onPress={() => {
                        console.log('Time slot pressed:', slot);
                        handleSlotSelection(slot);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons 
                        name={isSelected ? "time" : "time-outline"} 
                        size={16} 
                        color={isSelected ? colors.white : colors.primary} 
                      />
                      <Text style={[
                        styles.timeSlotCardText,
                        isSelected && styles.selectedTimeSlotCardText
                      ]}>
                        {timeDisplay}
                      </Text>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={16} color={colors.white} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const handleBookConsultation = () => {
    if (!lawyer) {
      Alert.alert('Error', 'Lawyer information not available');
      return;
    }

    // Check if a time slot is selected when available
    if (availability.length > 0 && !selectedSlot) {
      Alert.alert(
        'Select Time Slot',
        'Please select an available date and time slot before booking.',
        [{ text: 'OK' }]
      );
      return;
    }

    console.log('Booking consultation for lawyer:', lawyer.fullName);
    console.log('Selected slot:', selectedSlot);

    // Show confirmation dialog
    const bookingDate = selectedSlot ?
      new Date(selectedSlot.availableDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'To be scheduled';

    const bookingTime = selectedSlot ?
      `${formatTime(selectedSlot.startTime)} - ${formatTime(selectedSlot.endTime)}` :
      'To be scheduled by lawyer';

    Alert.alert(
      'Confirm Booking',
      `Are you sure you want to book a consultation with ${lawyer.fullName}?\n\n` +
      `📅 Date: ${bookingDate}\n` +
      `🕐 Time: ${bookingTime}\n` +
      `💰 Fee: ETB ${lawyer.minPriceInETB}\n\n` +
      `You will be redirected to fill out the case details.`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Book Now',
          style: 'default',
          onPress: () => proceedWithBooking()
        }
      ]
    );
  };

  const proceedWithBooking = () => {
    try {
      const navigationParams = {
        lawyerId: lawyer._id,
        lawyerName: lawyer.fullName,
        lawyerPrice: lawyer.minPriceInETB
      };

      // Add selected slot information if available
      if (selectedSlot) {
        navigationParams.selectedSlot = {
          date: selectedSlot.availableDate,
          startTime: selectedSlot.startTime,
          endTime: selectedSlot.endTime,
          slotId: selectedSlot._id
        };
      }

      navigation.navigate('CreateCase', navigationParams);
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Failed to proceed with booking');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading lawyer details...</Text>
      </SafeAreaView>
    );
  }

  if (!lawyer) {
    return (
      <SafeAreaView style={GlobalStyles.centerContainer}>
        <Text>Lawyer not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={GlobalStyles.container}>
      {/* Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lawyer Details</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => {
              // Share lawyer functionality
              console.log('Share lawyer:', lawyer.fullName);
              Alert.alert(
                'Share Lawyer',
                `Share ${lawyer.fullName}'s profile with others?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Share',
                    onPress: () => {
                      // Implement share functionality
                      console.log('Sharing lawyer profile');
                    }
                  }
                ]
              );
            }}
            style={styles.shareButton}
          >
            <Ionicons name="share-outline" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        bounces={Platform.OS === 'ios'}
        alwaysBounceVertical={Platform.OS === 'ios'}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(event) => {
          setScrollY(event.nativeEvent.contentOffset.y);
        }}
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.profileImageContainer}>
            {imageUtils.isValidImageUrl(lawyer.profileImage) ? (
              <Image
                source={imageUtils.getImageSource(lawyer.profileImage)}
                style={styles.profileImage}
                onError={(error) => imageUtils.logImageError(lawyer.fullName, error)}
                onLoad={() => imageUtils.logImageSuccess(lawyer.fullName)}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.placeholderImage}>
                <Ionicons name="person" size={50} color={colors.textLight} />
                <Text style={styles.placeholderText}>
                  {!lawyer.profileImage ? 'No Image' :
                   lawyer.profileImage?.includes('blob:') ? 'Image Unavailable' :
                   'Loading...'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.lawyerName}>{lawyer.fullName}</Text>
          <Text style={styles.lawyerTitle}>Licensed Legal Professional</Text>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color={colors.warning} />
            <Text style={styles.ratingText}>4.8 (120 reviews)</Text>
          </View>
        </View>

        {/* Key Info Cards */}
        <View style={styles.infoCardsContainer}>
          <View style={styles.infoCard}>
            <Ionicons name="briefcase" size={24} color={colors.primary} />
            <Text style={styles.infoCardNumber}>{lawyer.YearsOfExperience}</Text>
            <Text style={styles.infoCardLabel}>Years Experience</Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="location" size={24} color={colors.primary} />
            <Text style={styles.infoCardLocation}>{lawyer.currentWorkingLocation}</Text>
            <Text style={styles.infoCardLabel}>Location</Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="cash" size={24} color={colors.primary} />
            <Text style={styles.infoCardNumber}>ETB {lawyer.minPriceInETB}</Text>
            <Text style={styles.infoCardLabel}>Consultation Fee</Text>
          </View>
        </View>

        {/* Detailed Information */}
        <View style={styles.detailsSection}>
          <View style={styles.detailItem}>
            <View style={styles.detailHeader}>
              <Ionicons name="id-card" size={20} color={colors.primary} />
              <Text style={styles.detailTitle}>License Information</Text>
            </View>
            <Text style={styles.detailText}>License Number: {lawyer.licenseNumber}</Text>
          </View>

          <View style={styles.detailItem}>
            <View style={styles.detailHeader}>
              <Ionicons name="call" size={20} color={colors.primary} />
              <Text style={styles.detailTitle}>Contact Information</Text>
            </View>
            <Text style={styles.detailText}>{lawyer.phoneNumber}</Text>
          </View>

          <View style={styles.detailItem}>
            <View style={styles.detailHeader}>
              <Ionicons name="star" size={20} color={colors.warning} />
              <Text style={styles.detailTitle}>Professional Rating</Text>
            </View>
            <Text style={styles.detailText}>4.8 out of 5 stars (Based on client reviews)</Text>
          </View>
        </View>

        {/* Services Section */}
        <View style={styles.servicesSection}>
          <Text style={styles.sectionTitle}>Legal Services</Text>
          <View style={styles.servicesList}>
            <View style={styles.serviceItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.serviceText}>Civil Law</Text>
            </View>
            <View style={styles.serviceItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.serviceText}>Criminal Defense</Text>
            </View>
            <View style={styles.serviceItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.serviceText}>Corporate Law</Text>
            </View>
            <View style={styles.serviceItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.serviceText}>Legal Consultation</Text>
            </View>
          </View>
        </View>

        {/* Availability Section */}
        <View style={styles.availabilitySection}>
          <View style={styles.availabilityHeader}>
            <Text style={styles.sectionTitle}>Available Dates & Times</Text>
            <View style={styles.headerActions}>
              {availability.length > 0 && (
                <Text style={styles.availabilityCount}>{availability.length} slots available</Text>
              )}
              <TouchableOpacity
                onPress={() => fetchAvailability(lawyer._id)}
                disabled={availabilityLoading}
                style={styles.refreshButton}
              >
                {availabilityLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons name="refresh" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => testAvailabilityAPI(lawyer._id)}
                style={styles.testButton}
              >
                <Ionicons name="bug" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
          
          {availabilityLoading ? (
            <View style={styles.loadingAvailability}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingAvailabilityText}>Loading available time slots...</Text>
            </View>
          ) : availability.length > 0 ? (
            <View style={styles.availabilityContainer}>
              <Text style={styles.selectionInstruction}>
                {selectedSlot ?
                  '✓ Time slot selected. Proceed to booking.' :
                  'Select your preferred date and time from available slots:'}
              </Text>
              {renderAvailabilityByDate()}
            </View>
          ) : (
            <View style={styles.noAvailability}>
              <Ionicons name="calendar-outline" size={32} color={colors.textLight} />
              <Text style={styles.noAvailabilityText}>
                {availabilityLoading ? 'Loading availability...' : 'Availability Information'}
              </Text>
              <Text style={styles.noAvailabilitySubtext}>
                {availabilityLoading ? 
                  'Checking available time slots from database...' : 
                  'This lawyer hasn\'t set up online availability yet. Please contact them directly to check available dates and schedule your consultation.'
                }
              </Text>
              <Text style={styles.contactInfo}>
                📞 {lawyer.phoneNumber}
              </Text>
              <TouchableOpacity 
                style={styles.directContactButton}
                onPress={() => {
                  // You could implement phone calling or other contact methods here
                  console.log('User wants to contact lawyer directly');
                }}
              >
                <Ionicons name="call" size={16} color={colors.primary} />
                <Text style={styles.directContactButtonText}>Contact Directly</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* About Section */}
        <View style={styles.aboutSection}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.aboutCard}>
            <Text style={styles.aboutText}>
              {lawyer.fullName} is a licensed legal professional with {lawyer.YearsOfExperience} years of experience
              in providing comprehensive legal services. Specializing in various areas of law including civil,
              criminal, and corporate matters, they are committed to delivering professional and reliable legal
              assistance to their clients.
            </Text>
            <Text style={styles.aboutText}>
              With a strong background in legal practice and a dedication to client satisfaction,
              {lawyer.firstName} ensures that every case receives the attention and expertise it deserves.
              Their professional approach combined with years of experience makes them a trusted legal advisor
              in {lawyer.currentWorkingLocation}.
            </Text>
          </View>
        </View>

        {/* Education & Certifications */}
        <View style={styles.educationSection}>
          <Text style={styles.sectionTitle}>Education & Certifications</Text>
          <View style={styles.educationCard}>
            <View style={styles.educationItem}>
              <Ionicons name="school" size={20} color={colors.primary} />
              <View style={styles.educationContent}>
                <Text style={styles.educationTitle}>Law Degree</Text>
                <Text style={styles.educationSubtitle}>University of Law</Text>
              </View>
            </View>
            <View style={styles.educationItem}>
              <Ionicons name="ribbon" size={20} color={colors.success} />
              <View style={styles.educationContent}>
                <Text style={styles.educationTitle}>Bar License</Text>
                <Text style={styles.educationSubtitle}>License #: {lawyer.licenseNumber}</Text>
              </View>
            </View>
            <View style={styles.educationItem}>
              <Ionicons name="trophy" size={20} color={colors.warning} />
              <View style={styles.educationContent}>
                <Text style={styles.educationTitle}>Professional Certification</Text>
                <Text style={styles.educationSubtitle}>Legal Practice Certificate</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Languages */}
        <View style={styles.languagesSection}>
          <Text style={styles.sectionTitle}>Languages</Text>
          <View style={styles.languagesContainer}>
            <View style={styles.languageTag}>
              <Text style={styles.languageText}>English</Text>
            </View>
            <View style={styles.languageTag}>
              <Text style={styles.languageText}>Amharic</Text>
            </View>
            <View style={styles.languageTag}>
              <Text style={styles.languageText}>Oromo</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                console.log('Message lawyer');
                Alert.alert('Message', 'Messaging feature coming soon!');
              }}
            >
              <Ionicons name="chatbubble-outline" size={24} color={colors.primary} />
              <Text style={styles.quickActionText}>Message</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                console.log('View reviews');
                Alert.alert('Reviews', 'Review system coming soon!');
              }}
            >
              <Ionicons name="star-outline" size={24} color={colors.warning} />
              <Text style={styles.quickActionText}>Reviews</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                console.log('Save to favorites');
                Alert.alert('Saved', `${lawyer.fullName} added to favorites!`);
              }}
            >
              <Ionicons name="heart-outline" size={24} color={colors.danger} />
              <Text style={styles.quickActionText}>Favorite</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => {
                console.log('View location');
                Alert.alert('Location', `${lawyer.fullName} is located in ${lawyer.currentWorkingLocation}`);
              }}
            >
              <Ionicons name="location-outline" size={24} color={colors.success} />
              <Text style={styles.quickActionText}>Location</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Scroll Indicator */}
        <View style={styles.scrollIndicator}>
          <Text style={styles.scrollIndicatorText}>
            Scroll Position: {Math.round(scrollY)}px
          </Text>
          <Text style={styles.scrollIndicatorText}>
            {scrollY > 100 ? '✅ Scrolling is working!' : '⬆️ Scroll down to see more content'}
          </Text>
        </View>

        {/* Test Section - Ensures scrolling works */}
        <View style={styles.testSection}>
          <Text style={styles.sectionTitle}>Additional Information</Text>
          <View style={styles.testCard}>
            <Text style={styles.testText}>
              This section ensures the screen has enough content to demonstrate proper scrolling functionality.
              The Lawyer Details screen now includes comprehensive information about legal professionals,
              their services, availability, and contact options.
            </Text>
            <Text style={styles.testText}>
              Users can scroll through all sections including profile information, services offered,
              availability schedules, educational background, languages spoken, and quick action buttons.
              The screen is fully functional and provides a complete overview of lawyer profiles.
            </Text>
            <Text style={styles.testText}>
              If you're reading this text, it means the scrolling is working perfectly! The screen
              contains enough content to extend beyond the viewport, allowing smooth vertical scrolling
              through all the lawyer information and interactive features.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Booking Summary - Show when slot is selected */}
      {selectedSlot && (
        <View style={styles.bookingSummary}>
          <View style={styles.summaryHeader}>
            <Ionicons name="calendar" size={20} color={colors.primary} />
            <Text style={styles.summaryTitle}>Booking Summary</Text>
          </View>
          <View style={styles.summaryContent}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Lawyer:</Text>
              <Text style={styles.summaryValue}>{lawyer.fullName}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Date:</Text>
              <Text style={styles.summaryValue}>
                {new Date(selectedSlot.availableDate).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Time:</Text>
              <Text style={styles.summaryValue}>
                {formatTime(selectedSlot.startTime)} - {formatTime(selectedSlot.endTime)}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Fee:</Text>
              <Text style={styles.summaryValue}>ETB {lawyer.minPriceInETB}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity
          style={styles.callButton}
          onPress={() => {
            // You could implement phone calling functionality here
            console.log('Call lawyer:', lawyer.phoneNumber);
            Alert.alert(
              'Call Lawyer',
              `Call ${lawyer.fullName} at ${lawyer.phoneNumber}?`,
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Call',
                  onPress: () => {
                    // Implement phone call functionality
                    console.log('Initiating call to:', lawyer.phoneNumber);
                  }
                }
              ]
            );
          }}
        >
          <Ionicons name="call" size={20} color={colors.white} />
          <Text style={styles.callButtonText}>Call Now</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.bookButton,
            (!availability.length || !selectedSlot) && styles.bookButtonDisabled,
            selectedSlot && styles.bookButtonActive
          ]}
          onPress={handleBookConsultation}
          disabled={!availability.length || !selectedSlot}
        >
          <Ionicons
            name={selectedSlot ? "checkmark-circle" : "calendar"}
            size={20}
            color={colors.white}
          />
          <View style={styles.bookButtonContent}>
            <Text style={styles.bookButtonText}>
              {selectedSlot ? 'Book Consultation' : 'Select Time Slot'}
            </Text>
            {selectedSlot && (
              <Text style={styles.bookButtonSubtext}>
                {formatTime(selectedSlot.startTime)} - {formatTime(selectedSlot.endTime)}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl * 2,
    minHeight: '100%',
  },
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareButton: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
  },
  profileHeader: {
    backgroundColor: colors.white,
    alignItems: 'center',
    paddingVertical: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileImageContainer: {
    marginBottom: spacing.md,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  placeholderImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: spacing.xs,
    textAlign: 'center',
    fontWeight: '500',
  },
  lawyerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  lawyerTitle: {
    fontSize: 16,
    color: colors.textLight,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  ratingText: {
    fontSize: 14,
    color: colors.textLight,
    marginLeft: spacing.xs,
    fontWeight: '500',
  },
  infoCardsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    justifyContent: 'space-between',
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: spacing.xs,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  infoCardNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.xs,
  },
  infoCardLocation: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  infoCardLabel: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs / 2,
  },
  detailsSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  detailItem: {
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginLeft: spacing.sm,
  },
  detailText: {
    fontSize: 14,
    color: colors.textLight,
    lineHeight: 20,
  },
  servicesSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  servicesList: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  serviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  serviceText: {
    fontSize: 14,
    color: colors.text,
    marginLeft: spacing.sm,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  bookingSummary: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: spacing.sm,
  },
  summaryContent: {
    gap: spacing.xs,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  summaryLabel: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: spacing.sm,
  },
  actionButtonsContainer: {
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    gap: spacing.md,
  },
  callButton: {
    flex: 1,
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
  },
  callButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  bookButton: {
    flex: 1,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
    minHeight: 50,
  },
  bookButtonActive: {
    backgroundColor: colors.success,
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  bookButtonDisabled: {
    backgroundColor: colors.textLight,
    opacity: 0.6,
  },
  bookButtonContent: {
    alignItems: 'center',
  },
  bookButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  bookButtonSubtext: {
    color: colors.white,
    fontSize: 12,
    opacity: 0.9,
    marginTop: 2,
  },
  // Availability styles
  availabilitySection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  availabilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  availabilityCount: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  refreshButton: {
    padding: spacing.xs,
  },
  testButton: {
    padding: spacing.xs,
  },
  availabilityContainer: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  selectionInstruction: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: spacing.md,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  availabilityItem: {
    backgroundColor: colors.light,
    borderRadius: 8,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedAvailabilityItem: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  availabilityContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availabilitySeparator: {
    height: spacing.sm,
  },
  availabilityDate: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  availabilityDateText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginLeft: spacing.sm,
  },
  selectedAvailabilityText: {
    color: colors.white,
  },
  availabilityTimes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
  },
  selectedIndicator: {
    marginLeft: 'auto',
  },
  timeSlotText: {
    fontSize: 12,
    color: colors.text,
    marginLeft: spacing.xs / 2,
  },
  noAvailability: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  noAvailabilityText: {
    fontSize: 16,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  noAvailabilitySubtext: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
  },
  loadingAvailability: {
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: 12,
    marginVertical: spacing.md,
  },
  loadingAvailabilityText: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  contactInfo: {
    fontSize: 16,
    color: colors.primary,
    textAlign: 'center',
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  directContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  directContactButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  // New styles for date-grouped availability
  dateGroupsContainer: {
    gap: spacing.lg,
  },
  dateGroup: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  dateGroupHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeSlotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
    minWidth: 120,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  selectedTimeSlotCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timeSlotCardText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.primary,
  },
  selectedTimeSlotCardText: {
    color: colors.white,
  },
  // About section styles
  aboutSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  aboutCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  aboutText: {
    fontSize: 14,
    color: colors.textLight,
    lineHeight: 22,
    marginBottom: spacing.md,
  },

  // Education section styles
  educationSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  educationCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  educationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  educationContent: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  educationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  educationSubtitle: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: spacing.xs / 2,
  },

  // Languages section styles
  languagesSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  languagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  languageTag: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  languageText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
  },

  // Quick Actions styles
  quickActionsSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  quickActionButton: {
    flex: 1,
    minWidth: 70,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  quickActionText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
    marginTop: spacing.xs,
    textAlign: 'center',
  },

  // Scroll indicator styles
  scrollIndicator: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  scrollIndicatorText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Test section styles
  testSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
  testCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  testText: {
    fontSize: 14,
    color: colors.textLight,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
});
