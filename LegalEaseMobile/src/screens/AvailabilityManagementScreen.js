import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  RefreshControl,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

// Web fallback for date picker
const WebDatePicker = ({ isVisible, date, onConfirm, onCancel, minimumDate }) => {
  if (!isVisible) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '10px',
        maxWidth: '400px',
        width: '90%'
      }}>
        <h3>Select Date</h3>
        <input
          type="date"
          defaultValue={date.toISOString().split('T')[0]}
          min={minimumDate ? minimumDate.toISOString().split('T')[0] : undefined}
          onChange={(e) => {
            const selectedDate = new Date(e.target.value);
            onConfirm(selectedDate);
          }}
          style={{
            width: '100%',
            padding: '10px',
            fontSize: '16px',
            border: '1px solid #ddd',
            borderRadius: '5px',
            marginBottom: '20px'
          }}
        />
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            style={{
              padding: '10px 20px',
              border: '1px solid #ddd',
              borderRadius: '5px',
              backgroundColor: 'white',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(new Date())}
            style={{
              padding: '10px 20px',
              border: 'none',
              borderRadius: '5px',
              backgroundColor: '#007AFF',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
import { availabilityService } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import { useFocusEffect } from '@react-navigation/native';

export default function AvailabilityManagementScreen({ navigation, route }) {
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);
  
  // New slot form data
  const [newSlot, setNewSlot] = useState({
    date: new Date(),
    startTime: '09:00',
    endTime: '17:00',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerKey, setDatePickerKey] = useState(0); // Force re-render

  const fetchAvailability = async () => {
    try {
      console.log('🔄 Fetching lawyer availability...');
      const response = await availabilityService.getAvailability();
      
      console.log('📋 API Response Status:', response.status);
      
      if (response.status === 200 && response.data) {
        let slots = [];
        
        // Handle different response structures
        if (Array.isArray(response.data)) {
          slots = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          slots = response.data.data;
        } else if (response.data.availableDates && Array.isArray(response.data.availableDates)) {
          slots = response.data.availableDates;
        }
        
        // Sort by date and time
        const sortedSlots = slots.sort((a, b) => {
          const dateA = new Date(a.availableDate);
          const dateB = new Date(b.availableDate);
          if (dateA.getTime() === dateB.getTime()) {
            return a.startTime.localeCompare(b.startTime);
          }
          return dateA - dateB;
        });
        
        setAvailableSlots(sortedSlots);
        console.log(`✅ Successfully loaded ${sortedSlots.length} availability slots`);
        
        if (sortedSlots.length > 0) {
          console.log('📅 Your availability schedule:');
          sortedSlots.forEach(slot => {
            const date = new Date(slot.availableDate).toDateString();
            console.log(`   ${date}: ${slot.startTime} - ${slot.endTime}`);
          });
        }
      } else if (response.status === 404) {
        console.log('📅 No availability data found - this is normal for first time setup');
        setAvailableSlots([]);
      } else {
        console.log('⚠️ Unexpected response structure');
        setAvailableSlots([]);
      }
    } catch (error) {
      console.error('❌ Error fetching availability:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      if (error.response?.status === 401) {
        Alert.alert(
          'Authentication Required', 
          'Please login again to manage your availability.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
      } else if (error.response?.status === 404) {
        // This is normal - lawyer profile or availability doesn't exist yet
        console.log('🆕 First time setup - no profile found yet');
        if (error.response?.data?.message?.includes('Lawyer profile not found')) {
          // Show helpful message about profile creation
          console.log('📋 Profile needs to be created first');
        }
        setAvailableSlots([]);
      } else {
        console.log('🔧 Connection or server issue - availability will be empty for now');
        setAvailableSlots([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAvailability();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchAvailability();

      // Check if returning from successful profile creation
      if (route.params?.profileCreated) {
        setShowSuccessBanner(true);
        // Auto-hide banner after 5 seconds
        setTimeout(() => {
          setShowSuccessBanner(false);
        }, 5000);

        // Clear the param to prevent showing banner on future visits
        navigation.setParams({ profileCreated: undefined });
      }
    }, [route.params?.profileCreated])
  );

  // Debug date picker state changes
  useEffect(() => {
    console.log('Date picker visibility changed:', showDatePicker);
  }, [showDatePicker]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const validateTimeSlot = () => {
    const start = newSlot.startTime.split(':').map(Number);
    const end = newSlot.endTime.split(':').map(Number);
    const startMinutes = start[0] * 60 + start[1];
    const endMinutes = end[0] * 60 + end[1];
    
    if (endMinutes <= startMinutes) {
      Alert.alert('Invalid Time', 'End time must be after start time.');
      return false;
    }
    
    if (endMinutes - startMinutes < 30) {
      Alert.alert('Invalid Duration', 'Minimum slot duration is 30 minutes.');
      return false;
    }
    
    return true;
  };

  const handleSaveSlot = async () => {
    if (!validateTimeSlot()) return;

    try {
      setLoading(true);
      
      const slotData = {
        availableDate: newSlot.date.toISOString().split('T')[0],
        startTime: newSlot.startTime,
        endTime: newSlot.endTime,
      };

      console.log('💾 Saving availability slot:', {
        date: slotData.availableDate,
        time: `${slotData.startTime} - ${slotData.endTime}`,
        dayOfWeek: newSlot.date.toLocaleDateString('en-US', { weekday: 'long' }),
        isEditing: !!editingSlot
      });

      if (editingSlot) {
        // Update existing slot (if API supports it)
        // For now, we'll delete and recreate
        await availabilityService.deleteAvailability(editingSlot._id);
      }

      const response = await availabilityService.createAvailability(slotData);
      
      if (response.status === 200 || response.status === 201) {
        const dateStr = newSlot.date.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric'
        });
        const timeStr = `${formatTime(newSlot.startTime)} - ${formatTime(newSlot.endTime)}`;
        
        Alert.alert(
          'Success!',
          `Your availability for ${dateStr} from ${timeStr} has been saved. Clients can now book appointments during this time.`,
          [{ text: 'OK' }]
        );
        setModalVisible(false);
        setEditingSlot(null);
        resetForm();
        await fetchAvailability();
      } else {
        throw new Error('Failed to save slot');
      }
    } catch (error) {
      console.error('❌ Error saving availability slot:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      let errorMessage = 'Failed to save availability slot.';
      let alertTitle = 'Error';
      
      if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || 'Invalid slot data. Please check your inputs.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Please login again to manage your availability.';
      } else if (error.response?.status === 404 && error.response?.data?.message?.includes('Lawyer profile not found')) {
        alertTitle = 'Profile Setup Required';
        errorMessage = 'You need to create your lawyer profile first before setting availability. Would you like to create your profile now?';
        
        Alert.alert(
          alertTitle,
          errorMessage,
          [
            { text: 'Later', style: 'cancel' },
            {
              text: 'Create Profile',
              onPress: () => {
                setModalVisible(false);
                navigation.navigate('LawyerProfileManagement');
              }
            }
          ]
        );
        return;
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error occurred. Please try again later or contact support.';
      }
      
      Alert.alert(alertTitle, errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSlot = async (slotId, dateStr, timeStr) => {
    Alert.alert(
      'Delete Availability',
      `Are you sure you want to delete the slot on ${dateStr} at ${timeStr}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await availabilityService.deleteAvailability(slotId);
              Alert.alert('Success', 'Availability slot deleted successfully!');
              await fetchAvailability();
            } catch (error) {
              console.error('Error deleting slot:', error);
              Alert.alert('Error', 'Failed to delete availability slot.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setNewSlot({
      date: new Date(),
      startTime: '09:00',
      endTime: '17:00',
    });
  };

  const openAddModal = () => {
    setEditingSlot(null);
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (slot) => {
    setEditingSlot(slot);
    setNewSlot({
      date: new Date(slot.availableDate),
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
    setModalVisible(true);
  };

  const renderAvailabilitySlot = (slot, index) => {
    console.log('Rendering slot:', {
      date: slot.availableDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      formattedDate: formatDate(slot.availableDate),
      formattedTime: `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`
    });

    return (
      <View key={index} style={styles.slotCard}>
        <View style={styles.slotHeader}>
          <View style={styles.slotInfo}>
            <Text style={styles.slotDate} numberOfLines={2}>
              {formatDate(slot.availableDate)}
            </Text>
            <Text style={styles.slotTime} numberOfLines={1}>
              {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
            </Text>
          </View>
          <View style={styles.slotActions}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => openEditModal(slot)}
            >
              <Ionicons name="pencil" size={16} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteSlot(
                slot._id,
                formatDate(slot.availableDate),
                `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`
              )}
            >
              <Ionicons name="trash" size={16} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const timeOptions = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute of ['00', '30']) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute}`;
      timeOptions.push(timeStr);
    }
  }

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading availability...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Availability</Text>
        <TouchableOpacity onPress={openAddModal} style={styles.addButton}>
          <Ionicons name="add" size={24} color={colors.white} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
        >
        {/* Success Banner */}
        {showSuccessBanner && (
          <View style={styles.successBanner}>
            <View style={styles.successBannerContent}>
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
              <View style={styles.successBannerText}>
                <Text style={styles.successBannerTitle}>Profile Created Successfully! ✅</Text>
                <Text style={styles.successBannerSubtitle}>
                  You can now set your availability for client bookings.
                </Text>
              </View>
              <TouchableOpacity 
                onPress={() => setShowSuccessBanner(false)}
                style={styles.successBannerClose}
              >
                <Ionicons name="close" size={20} color={colors.success} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Enhanced Instructions */}
        <View style={styles.helpSection}>
          <View style={styles.helpHeader}>
            <Ionicons name="calendar" size={28} color={colors.primary} />
            <Text style={styles.helpTitle}>Set Your Available Times</Text>
          </View>
          
          <View style={styles.helpContent}>
            <Text style={styles.helpDescription}>
              Let clients know when you're available for consultations. You have complete flexibility to set your schedule.
            </Text>
            
            <View style={styles.stepsContainer}>
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}><Text style={styles.stepNumberText}>1</Text></View>
                <Text style={styles.stepText}>Tap the + button to add a new available time slot</Text>
              </View>
              
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}><Text style={styles.stepNumberText}>2</Text></View>
                <Text style={styles.stepText}>Choose ANY date - today, tomorrow, next month, any day you want</Text>
              </View>
              
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}><Text style={styles.stepNumberText}>3</Text></View>
                <Text style={styles.stepText}>Select your start and end times (6 AM to 11:30 PM available)</Text>
              </View>
              
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}><Text style={styles.stepNumberText}>4</Text></View>
                <Text style={styles.stepText}>Save and repeat for all your available times</Text>
              </View>
            </View>
            
            <View style={styles.benefitBox}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.benefitText}>Clients will see these times when booking consultations with you</Text>
            </View>
          </View>
        </View>

        {availableSlots.length > 0 ? (
          <View style={styles.slotsSection}>
            <Text style={styles.sectionTitle}>Your Available Slots ({availableSlots.length})</Text>
            {availableSlots.map((slot, index) => renderAvailabilitySlot(slot, index))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyStateIconContainer}>
              <Ionicons name="calendar-outline" size={64} color={colors.primary} />
              <View style={styles.emptyStateIconBadge}>
                <Ionicons name="add" size={24} color={colors.white} />
              </View>
            </View>
            
            <Text style={styles.emptyStateTitle}>Ready to Set Your Schedule?</Text>
            <Text style={styles.emptyStateText}>
              You haven't added any available times yet. Once you do, clients will be able to book consultations with you during those times.
            </Text>
            
            <View style={styles.emptyStateFeatures}>
              <View style={styles.featureItem}>
                <Ionicons name="calendar" size={16} color={colors.primary} />
                <Text style={styles.featureText}>Choose any date - today, tomorrow, next month</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="time" size={16} color={colors.primary} />
                <Text style={styles.featureText}>Set times from 6:00 AM to 11:30 PM</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="repeat" size={16} color={colors.primary} />
                <Text style={styles.featureText}>Add multiple slots for the same day</Text>
              </View>
            </View>
            
            <TouchableOpacity style={styles.emptyStateButton} onPress={openAddModal}>
              <Ionicons name="add-circle" size={20} color={colors.white} />
              <Text style={styles.emptyStateButtonText}>Add Your First Available Time</Text>
            </TouchableOpacity>
          </View>
        )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Add/Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingSlot ? 'Edit Availability' : 'Add Availability'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalBody}>
              {console.log('Modal opened with date:', newSlot.date.toLocaleDateString())}
              {/* Enhanced Date Picker */}
              <View style={styles.datePickerSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="calendar" size={24} color={colors.primary} />
                  <Text style={styles.sectionHeaderText}>Choose Your Available Date</Text>
                </View>
                
                <View style={styles.dateInstructions}>
                  <Text style={styles.instructionText}>
                    📅 Select ANY date - today, tomorrow, next month, any day you want!
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={styles.enhancedDateButton}
                  onPress={() => {
                    console.log('Date picker button pressed');
                    setDatePickerKey(prev => prev + 1); // Force re-render
                    // Small delay to ensure state update
                    setTimeout(() => {
                      setShowDatePicker(true);
                      console.log('Date picker modal should now be visible');
                    }, 100);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.dateButtonContent}>
                    <View style={styles.dateButtonLeft}>
                      <View style={styles.calendarIconContainer}>
                        <Ionicons name="calendar" size={28} color={colors.white} />
                      </View>
                      <View style={styles.dateTextContainer}>
                        <Text style={styles.selectedDateLabel}>Selected Date:</Text>
                        <Text style={styles.selectedDateText}>
                          {newSlot.date.toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.dateButtonRight}>
                      <Text style={styles.tapToChangeText}>Tap to Change</Text>
                      <Ionicons name="chevron-forward" size={20} color={colors.primary} />
                    </View>
                  </View>
                </TouchableOpacity>
                {showDatePicker && (
                  Platform.OS === 'web' ? (
                    <WebDatePicker
                      isVisible={showDatePicker}
                      date={newSlot.date}
                      minimumDate={new Date()}
                      onConfirm={(selectedDate) => {
                        console.log('Date selected:', selectedDate);
                        setShowDatePicker(false);
                        if (selectedDate) {
                          setNewSlot(prev => ({ ...prev, date: selectedDate }));
                          console.log('New date set:', selectedDate.toLocaleDateString());
                        }
                      }}
                      onCancel={() => {
                        console.log('Date picker cancelled');
                        setShowDatePicker(false);
                      }}
                    />
                  ) : (
                    <DateTimePickerModal
                      key={datePickerKey}
                      isVisible={showDatePicker}
                      mode="date"
                      date={newSlot.date}
                      minimumDate={new Date()}
                      display="default"
                      onConfirm={(selectedDate) => {
                        console.log('Date selected:', selectedDate);
                        setShowDatePicker(false);
                        if (selectedDate) {
                          setNewSlot(prev => ({ ...prev, date: selectedDate }));
                          console.log('New date set:', selectedDate.toLocaleDateString());
                        }
                      }}
                      onCancel={() => {
                        console.log('Date picker cancelled');
                        setShowDatePicker(false);
                      }}
                    />
                  )
                )}
              </View>

              {/* Start Time */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Start Time</Text>
                <Text style={styles.timeHint}>Available from 6:00 AM to 11:30 PM</Text>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={timeOptions.slice(12, 47)} // 6:00 AM to 11:30 PM
                  keyExtractor={(item) => `start-${item}`}
                  renderItem={({ item: time }) => (
                    <TouchableOpacity
                      style={[
                        styles.timeOption,
                        newSlot.startTime === time && styles.timeOptionSelected
                      ]}
                      onPress={() => setNewSlot(prev => ({ ...prev, startTime: time }))}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.timeOptionText,
                        newSlot.startTime === time && styles.timeOptionTextSelected
                      ]}>
                        {formatTime(time)}
                      </Text>
                    </TouchableOpacity>
                  )}
                  ItemSeparatorComponent={() => <View style={{ width: spacing.lg }} />}
                  contentContainerStyle={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}
                />
              </View>

              {/* End Time */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>End Time</Text>
                <Text style={styles.timeHint}>Must be at least 30 minutes after start time</Text>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={timeOptions.slice(13, 48)} // 6:30 AM to 12:00 AM (next day)
                  keyExtractor={(item) => `end-${item}`}
                  renderItem={({ item: time }) => {
                    // Disable times that are too early
                    const startTimeIndex = timeOptions.indexOf(newSlot.startTime);
                    const currentTimeIndex = timeOptions.indexOf(time);
                    const isDisabled = currentTimeIndex <= startTimeIndex;

                    return (
                      <TouchableOpacity
                        style={[
                          styles.timeOption,
                          newSlot.endTime === time && styles.timeOptionSelected,
                          isDisabled && styles.timeOptionDisabled
                        ]}
                        onPress={() => {
                          if (!isDisabled) {
                            setNewSlot(prev => ({ ...prev, endTime: time }));
                          }
                        }}
                        disabled={isDisabled}
                        activeOpacity={0.7}
                      >
                        <Text style={[
                          styles.timeOptionText,
                          newSlot.endTime === time && styles.timeOptionTextSelected,
                          isDisabled && styles.timeOptionTextDisabled
                        ]}>
                          {formatTime(time)}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                  ItemSeparatorComponent={() => <View style={{ width: spacing.lg }} />}
                  contentContainerStyle={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}
                />
              </View>
            </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveSlot}
              >
                <Text style={styles.saveButtonText}>
                  {editingSlot ? 'Update' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    padding: spacing.xs,
  },
  keyboardContainer: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2, // Extra padding for bottom
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  // Success Banner Styles
  successBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: 16,
    backgroundColor: colors.successLight || '#E8F5E8',
    borderWidth: 2,
    borderColor: colors.success || '#28a745',
    shadowColor: colors.success || '#28a745',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  successBannerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    gap: spacing.md,
  },
  successBannerText: {
    flex: 1,
  },
  successBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.success || '#28a745',
    marginBottom: spacing.xs,
  },
  successBannerSubtitle: {
    fontSize: 14,
    color: colors.success || '#28a745',
    lineHeight: 20,
  },
  successBannerClose: {
    padding: spacing.xs,
  },
  // Enhanced help section styles
  helpSection: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  helpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  helpTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginLeft: spacing.sm,
  },
  helpContent: {
    gap: spacing.md,
  },
  helpDescription: {
    fontSize: 16,
    color: colors.textLight,
    lineHeight: 22,
    textAlign: 'center',
  },
  stepsContainer: {
    gap: spacing.md,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  stepText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
    lineHeight: 20,
  },
  benefitBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  benefitText: {
    fontSize: 13,
    color: colors.success,
    fontWeight: '500',
    flex: 1,
  },
  slotsSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  slotCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    minHeight: 80, // Ensure minimum height
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start', // Changed from 'center' to 'flex-start'
    flex: 1,
  },
  slotInfo: {
    flex: 1,
    minHeight: 50, // Ensure minimum height for text
  },
  slotDate: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text || '#2c3e50',
    marginBottom: 2,
  },
  slotTime: {
    fontSize: 14,
    color: colors.textLight || '#7b8a9b',
  },
  slotActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  editButton: {
    backgroundColor: colors.light,
    padding: spacing.sm,
    borderRadius: 8,
  },
  deleteButton: {
    backgroundColor: colors.errorLight,
    padding: spacing.sm,
    borderRadius: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.white,
    borderRadius: 16,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  emptyStateIconContainer: {
    position: 'relative',
    marginBottom: spacing.lg,
  },
  emptyStateIconBadge: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    backgroundColor: colors.primary,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.white,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 15,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  emptyStateFeatures: {
    width: '100%',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  featureText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  emptyStateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    minHeight: '70%',
    flexDirection: 'column',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalScrollView: {
    flex: 1,
  },
  modalScrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalBody: {
    minHeight: 350,
  },
  inputGroup: {
    marginBottom: spacing.xl,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  timeHint: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: spacing.sm,
    fontStyle: 'italic',
  },
  // Enhanced Date Picker Styles
  datePickerSection: {
    marginBottom: spacing.xl * 1.5,
    backgroundColor: colors.light,
    borderRadius: 16,
    padding: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  sectionHeaderText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  dateInstructions: {
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  instructionText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '500',
    textAlign: 'center',
  },
  enhancedDateButton: {
    backgroundColor: colors.white,
    borderRadius: 16,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  dateButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  dateButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
  },
  calendarIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateTextContainer: {
    flex: 1,
  },
  selectedDateLabel: {
    fontSize: 12,
    color: colors.textLight,
    fontWeight: '500',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectedDateText: {
    fontSize: 16,
    color: colors.text || '#2c3e50',
    fontWeight: '700',
  },
  dateButtonRight: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  tapToChangeText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // Legacy date button styles (keeping for backwards compatibility)
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: spacing.md,
    borderRadius: 12,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  dateButtonText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
    marginLeft: spacing.sm,
  },
  timeOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  timeOption: {
    backgroundColor: colors.light,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    minWidth: 80,
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  timeOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  timeOptionText: {
    fontSize: 16,
    color: colors.text || '#2c3e50',
    fontWeight: '600',
    textAlign: 'center',
  },
  timeOptionTextSelected: {
    color: colors.white || '#ffffff',
  },
  timeOptionDisabled: {
    backgroundColor: colors.lightGray,
    borderColor: colors.lightGray,
    opacity: 0.4,
  },
  timeOptionTextDisabled: {
    color: colors.textLight,
    opacity: 0.6,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg, // Extra padding for iOS home indicator
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: colors.text,
  },
  saveButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    color: colors.white,
    fontWeight: '600',
  },
  // Responsive styles for different screen sizes
  '@media (max-width: 375px)': {
    headerTitle: {
      fontSize: 16,
    },
    helpTitle: {
      fontSize: 18,
    },
    modalTitle: {
      fontSize: 16,
    },
    sectionHeaderText: {
      fontSize: 16,
    },
    emptyStateTitle: {
      fontSize: 18,
    },
  },
  '@media (min-width: 768px)': {
    content: {
      maxWidth: 600,
      alignSelf: 'center',
      width: '100%',
    },
    modalContent: {
      maxWidth: 500,
      alignSelf: 'center',
      marginHorizontal: spacing.lg,
      marginBottom: spacing.lg,
    },
  },
});
