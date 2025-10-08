import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../styles/GlobalStyles';
import { availabilityService } from '../services/api';

const DateTimePicker = ({ lawyerId, onDateTimeSelect, selectedDateTime }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  useEffect(() => {
    if (modalVisible && lawyerId) {
      fetchAvailability();
    }
  }, [modalVisible, lawyerId]);

  const fetchAvailability = async () => {
    setLoading(true);
    try {
      const response = await availabilityService.getAvailability(lawyerId);
      if (response.status === 200 && response.data) {
        // Filter future dates only
        const futureSlots = response.data.filter(slot => {
          const slotDate = new Date(slot.availableDate);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return slotDate >= today;
        });
        setAvailability(futureSlots);
      } else {
        setAvailability([]);
      }
    } catch (error) {
      console.error('Error fetching availability:', error);
      setAvailability([]);
    } finally {
      setLoading(false);
    }
  };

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
    // Convert 24-hour format to 12-hour format
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const generateTimeSlots = (startTime, endTime) => {
    const slots = [];
    const start = parseInt(startTime.split(':')[0]);
    const end = parseInt(endTime.split(':')[0]);
    
    for (let hour = start; hour < end; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
      if (hour + 0.5 < end) {
        slots.push(`${hour.toString().padStart(2, '0')}:30`);
      }
    }
    return slots;
  };

  const handleSlotSelect = (slot, timeSlot) => {
    const selectedSlot = {
      date: slot.availableDate,
      time: timeSlot,
      displayDate: formatDate(slot.availableDate),
      displayTime: formatTime(timeSlot)
    };
    setSelectedSlot(selectedSlot);
  };

  const handleConfirm = () => {
    if (selectedSlot) {
      onDateTimeSelect(selectedSlot);
      setModalVisible(false);
    }
  };

  const renderAvailabilitySlot = (slot, index) => {
    const timeSlots = generateTimeSlots(slot.startTime, slot.endTime);
    
    return (
      <View key={index} style={styles.slotContainer}>
        <Text style={styles.dateText}>{formatDate(slot.availableDate)}</Text>
        <View style={styles.timeSlotsContainer}>
          {timeSlots.map((timeSlot, timeIndex) => (
            <View key={`${slot.availableDate}-${timeSlot}`}>
              <TouchableOpacity
                style={[
                  styles.timeSlot,
                  selectedSlot?.date === slot.availableDate &&
                  selectedSlot?.time === timeSlot &&
                  styles.selectedTimeSlot
                ]}
                onPress={() => handleSlotSelect(slot, timeSlot)}
              >
                <Text style={[
                  styles.timeSlotText,
                  selectedSlot?.date === slot.availableDate &&
                  selectedSlot?.time === timeSlot &&
                  styles.selectedTimeSlotText
                ]}>
                  {formatTime(timeSlot)}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Preferred Consultation Time</Text>
      <TouchableOpacity 
        style={styles.pickerButton} 
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
        <Text style={styles.pickerButtonText}>
          {selectedDateTime 
            ? `${selectedDateTime.displayDate} at ${selectedDateTime.displayTime}`
            : 'Select Date & Time'
          }
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textLight} />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Appointment Time</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Loading available times...</Text>
                </View>
              ) : availability.length > 0 ? (
                <>
                  <Text style={styles.instructionText}>
                    Select your preferred date and time from the lawyer's available slots:
                  </Text>
                  {availability.map((slot, index) => (
                    <View key={slot._id || index}>
                      {renderAvailabilitySlot(slot, index)}
                    </View>
                  ))}
                </>
              ) : (
                <View style={styles.noAvailabilityContainer}>
                  <Ionicons name="calendar-outline" size={48} color={colors.textLight} />
                  <Text style={styles.noAvailabilityText}>
                    No availability found
                  </Text>
                  <Text style={styles.noAvailabilitySubtext}>
                    This lawyer hasn't set up their availability yet. You can still create the case and they will contact you to schedule.
                  </Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[
                  styles.confirmButton, 
                  !selectedSlot && styles.confirmButtonDisabled
                ]} 
                onPress={handleConfirm}
                disabled={!selectedSlot}
              >
                <Text style={[
                  styles.confirmButtonText,
                  !selectedSlot && styles.confirmButtonTextDisabled
                ]}>
                  Confirm
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  pickerButtonText: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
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
    maxHeight: '80%',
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
  modalBody: {
    flex: 1,
    padding: spacing.lg,
  },
  instructionText: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    fontSize: 16,
    color: colors.textLight,
    marginTop: spacing.md,
  },
  slotContainer: {
    marginBottom: spacing.xl,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  timeSlotsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeSlot: {
    backgroundColor: colors.light,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedTimeSlot: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timeSlotText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  selectedTimeSlotText: {
    color: colors.white,
  },
  noAvailabilityContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  noAvailabilityText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textLight,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  noAvailabilitySubtext: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
  confirmButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: colors.textLight,
  },
  confirmButtonText: {
    fontSize: 16,
    color: colors.white,
    fontWeight: '600',
  },
  confirmButtonTextDisabled: {
    color: colors.white,
    opacity: 0.7,
  },
});

export default DateTimePicker;
