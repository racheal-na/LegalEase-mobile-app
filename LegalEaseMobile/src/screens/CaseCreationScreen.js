import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  FlatList,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { lawyerProfileService, availabilityService, caseService, imageUtils, tokenUtils } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';

export default function CaseCreationScreen({ navigation, route }) {
  const [step, setStep] = useState(1); // 1: Lawyer Selection, 2: Details, 3: Documents
  const [lawyers, setLawyers] = useState([]);
  const [filteredLawyers, setFilteredLawyers] = useState([]);
  const [selectedLawyer, setSelectedLawyer] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Case details
  const [caseData, setCaseData] = useState({
    title: '',
    description: '',
    caseType: 'General',
    urgencyLevel: 'Normal',
    contactMethod: 'Phone',
  });

  // Documents
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [showScrollIndicator, setShowScrollIndicator] = useState(true);

  useEffect(() => {
    fetchLawyers();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredLawyers(lawyers);
    } else {
      const filtered = lawyers.filter(lawyer =>
        lawyer.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lawyer.currentWorkingLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lawyer.specialization?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredLawyers(filtered);
    }
  }, [searchQuery, lawyers]);

  const fetchLawyers = async () => {
    setLoading(true);
    try {
      const response = await lawyerProfileService.getAllProfiles();
      if (response.data && Array.isArray(response.data)) {
        setLawyers(response.data);
        setFilteredLawyers(response.data);
      }
    } catch (error) {
      console.error('Error fetching lawyers:', error);
      Alert.alert('Error', 'Failed to load lawyers');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async (lawyerId) => {
    try {
      const response = await availabilityService.getAvailability(lawyerId);
      if (response.data && Array.isArray(response.data)) {
        setAvailability(response.data);
      } else {
        setAvailability([]);
      }
    } catch (error) {
      console.error('Error fetching availability:', error);
      setAvailability([]);
    }
  };

  const selectLawyer = (lawyer) => {
    setSelectedLawyer(lawyer);
    fetchAvailability(lawyer._id);
    setStep(2);
  };

  const selectTimeSlot = (slot) => {
    setSelectedSlot(slot);
  };

  const pickDocument = async () => {
    try {
      console.log('Opening document picker...');
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      console.log('Document picker result:', result);
      console.log('Result type:', result.type);
      console.log('Result canceled:', result.canceled);
      console.log('Result assets:', result.assets);

      // Handle different result structures for different versions
      if (result.type === 'success' || (!result.canceled && result.assets && result.assets.length > 0)) {
        let selectedFile;

        // Handle different result structures
        if (result.assets && result.assets.length > 0) {
          selectedFile = result.assets[0];
        } else if (result.uri) {
          // Fallback for older versions
          selectedFile = {
            uri: result.uri,
            name: result.name || 'document',
            size: result.size,
            mimeType: result.mimeType || 'application/octet-stream',
          };
        } else {
          console.log('No file data found in result');
          Alert.alert('Error', 'No file was selected. Please try again.');
          return;
        }

        console.log('Document selected successfully:', selectedFile.name || selectedFile.uri);

        // Validate file size (max 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB in bytes
        if (selectedFile.size && selectedFile.size > maxSize) {
          Alert.alert('Error', 'File size too large. Please select a file smaller than 10MB.');
          return;
        }

        const newDocument = {
          id: Date.now().toString(),
          name: selectedFile.name || `document_${Date.now()}`,
          uri: selectedFile.uri,
          type: selectedFile.mimeType || selectedFile.type || 'application/octet-stream',
          size: selectedFile.size,
        };

        console.log('Adding document to list:', newDocument);
        setDocuments(prev => [...prev, newDocument]);

        Alert.alert('Success', `Document "${newDocument.name}" added successfully!`);
      } else if (result.canceled) {
        console.log('Document selection cancelled by user');
      } else {
        console.log('Document selection failed or no file selected');
        Alert.alert('Error', 'No document was selected. Please try again.');
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document. Please try again.');
    }
  };

  const removeDocument = (documentId) => {
    console.log('Removing document:', documentId);
    const documentToRemove = documents.find(doc => doc.id === documentId);
    setDocuments(prev => prev.filter(doc => doc.id !== documentId));

    if (documentToRemove) {
      Alert.alert('Success', `Document "${documentToRemove.name}" removed successfully!`);
    }
  };

  const downloadDocument = async (document) => {
    try {
      if (Platform.OS === 'web') {
        // For web, create a download link
        const link = document.createElement('a');
        link.href = document.uri;
        link.download = document.name;
        link.click();
      } else {
        // For mobile, use Sharing
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(document.uri, {
            mimeType: document.type,
            dialogTitle: `Download ${document.name}`,
          });
        } else {
          Alert.alert('Error', 'Sharing is not available on this device');
        }
      }
    } catch (error) {
      console.error('Error downloading document:', error);
      Alert.alert('Error', 'Failed to download document');
    }
  };

  const createCase = async () => {
    if (!selectedLawyer || !selectedSlot) {
      Alert.alert('Error', 'Please select a lawyer and time slot');
      return;
    }

    if (!caseData.title.trim() || !caseData.description.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Check if user is logged in
    const token = await tokenUtils.getToken();
    if (!token) {
      Alert.alert('Error', 'You must be logged in to create a case. Please login first.');
      return;
    }

    setLoading(true);
    try {
      const casePayload = {
        lawyerId: selectedLawyer._id,
        caseTitle: caseData.title,
        caseDiscription: caseData.description, // Note: backend has typo "caseDiscription"
        caseType: caseData.caseType || 'General',
        appointmentTime: selectedSlot ? selectedSlot._id : null,
        caseFile: documents.length > 0 ? documents : null,
      };

      console.log('📤 Sending case payload:', casePayload);
      console.log('📋 Documents in payload:', casePayload.caseFile);
      console.log('📊 Documents count:', casePayload.caseFile ? casePayload.caseFile.length : 0);

      const response = await caseService.createCase(casePayload);

      console.log('📥 Case creation response:', response);
      console.log('📊 Response status:', response.status);
      console.log('📋 Response data:', response.data);

      if (response.status === 200 || response.status === 201) {
        console.log('✅ Case created successfully!');
        Alert.alert(
          'Success!',
          `Your case "${caseData.title}" has been created successfully!\n\n` +
          `Lawyer: ${selectedLawyer.fullName}\n` +
          `Date: ${new Date(selectedSlot.availableDate).toLocaleDateString()}\n` +
          `Time: ${formatTime(selectedSlot.startTime)} - ${formatTime(selectedSlot.endTime)}\n\n` +
          `You will be contacted via ${caseData.contactMethod.toLowerCase()}.`,
          [
            {
              text: 'View My Cases',
              onPress: () => navigation.navigate('UserTabs', { screen: 'My Cases' })
            },
            {
              text: 'Create Another',
              onPress: () => {
                // Reset form
                setStep(1);
                setSelectedLawyer(null);
                setSelectedSlot(null);
                setCaseData({
                  title: '',
                  description: '',
                  caseType: 'General',
                  urgencyLevel: 'Normal',
                  contactMethod: 'Phone',
                });
                setDocuments([]);
              },
              style: 'default'
            },
            {
              text: 'Done',
              onPress: () => navigation.goBack(),
              style: 'cancel'
            }
          ]
        );
      } else {
        console.log('⚠️ Unexpected response status:', response.status);
        Alert.alert('Warning', 'Case may have been created but received unexpected response');
      }
    } catch (error) {
      console.error('Error creating case:', error);
      let errorMessage = 'Failed to create case. Please try again.';

      if (error.response?.status === 401) {
        errorMessage = 'Please log in to create a case.';
      } else if (error.response?.status === 400) {
        errorMessage = 'Please check your case details and try again.';
      } else if (error.response?.status === 403) {
        errorMessage = 'You don\'t have permission to create cases with this lawyer.';
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const groupAvailabilityByDate = () => {
    const grouped = {};
    availability.forEach(slot => {
      const dateKey = slot.availableDate.split('T')[0];
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(slot);
    });

    const sortedDates = Object.keys(grouped).sort((a, b) => new Date(a) - new Date(b));
    return sortedDates.map(date => ({ date, slots: grouped[date] }));
  };

  const renderLawyerCard = ({ item: lawyer }) => (
    <TouchableOpacity
      style={styles.lawyerCard}
      onPress={() => selectLawyer(lawyer)}
      activeOpacity={0.7}
    >
      <View style={styles.lawyerCardContent}>
        <View style={styles.lawyerImageContainer}>
          {imageUtils.isValidImageUrl(lawyer.profileImage) ? (
            <Image
              source={imageUtils.getImageSource(lawyer.profileImage)}
              style={styles.lawyerImage}
              onError={(error) => imageUtils.logImageError(lawyer.fullName, error)}
              onLoad={() => imageUtils.logImageSuccess(lawyer.fullName)}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="person" size={30} color={colors.textLight} />
            </View>
          )}
        </View>

        <View style={styles.lawyerInfo}>
          <Text style={styles.lawyerName}>{lawyer.fullName}</Text>
          <Text style={styles.lawyerTitle}>Licensed Legal Professional</Text>
          <View style={styles.lawyerDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="briefcase" size={14} color={colors.primary} />
              <Text style={styles.detailText}>{lawyer.YearsOfExperience} years</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="location" size={14} color={colors.primary} />
              <Text style={styles.detailText}>{lawyer.currentWorkingLocation}</Text>
            </View>
          </View>
          <View style={styles.priceContainer}>
            <Text style={styles.priceText}>ETB {lawyer.minPriceInETB}</Text>
            <Text style={styles.priceLabel}>Consultation Fee</Text>
          </View>
        </View>

        <View style={styles.selectButton}>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderTimeSlot = (slot) => {
    const isSelected = selectedSlot && selectedSlot._id === slot._id;
    const timeDisplay = `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;

    return (
      <TouchableOpacity
        key={slot._id}
        style={[styles.timeSlotCard, isSelected && styles.selectedTimeSlotCard]}
        onPress={() => selectTimeSlot(slot)}
        activeOpacity={0.7}
      >
        <Ionicons
          name={isSelected ? "time" : "time-outline"}
          size={16}
          color={isSelected ? colors.white : colors.primary}
        />
        <Text style={[styles.timeSlotText, isSelected && styles.selectedTimeSlotText]}>
          {timeDisplay}
        </Text>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={16} color={colors.white} />
        )}
      </TouchableOpacity>
    );
  };

  const renderDocument = ({ item: document }) => (
    <View style={styles.documentItem}>
      <View style={styles.documentInfo}>
        <Ionicons name="document" size={20} color={colors.primary} />
        <View style={styles.documentDetails}>
          <Text style={styles.documentName} numberOfLines={1}>
            {document.name}
          </Text>
          <Text style={styles.documentSize}>
            {(document.size / 1024 / 1024).toFixed(2)} MB
          </Text>
        </View>
      </View>
      <View style={styles.documentActions}>
        <TouchableOpacity
          onPress={() => downloadDocument(document)}
          style={styles.downloadButton}
        >
          <Ionicons name="download" size={16} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => removeDocument(document.id)}
          style={styles.removeButton}
        >
          <Ionicons name="trash" size={16} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading && lawyers.length === 0) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading lawyers...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[GlobalStyles.container, Platform.OS === 'web' && styles.webContainer]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {step === 1 ? 'Select Lawyer' : step === 2 ? 'Case Details' : 'Upload Documents'}
        </Text>
        <View style={styles.stepIndicator}>
          <View style={[styles.stepDot, step >= 1 && styles.activeStep]} />
          <View style={[styles.stepDot, step >= 2 && styles.activeStep]} />
          <View style={[styles.stepDot, step >= 3 && styles.activeStep]} />
        </View>
      </View>

      {Platform.OS === 'web' ? (
        <View style={styles.webScrollContainer}>
          <ScrollView
            style={styles.webScrollView}
            contentContainerStyle={styles.webScrollContent}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            bounces={false}
            alwaysBounceVertical={false}
            overScrollMode="never"
            nestedScrollEnabled={false}
            scrollEnabled={true}
            persistentScrollbar={true}
            indicatorStyle="black"
            maximumZoomScale={1}
            minimumZoomScale={1}
            zoomScale={1}
            automaticallyAdjustContentInsets={false}
            contentInsetAdjustmentBehavior="never"
            onScroll={(event) => {
              const { contentOffset } = event.nativeEvent;
              if (contentOffset.y > 10 && showScrollIndicator) {
                setShowScrollIndicator(false);
              }
            }}
            scrollIndicatorInsets={{ right: 1 }}
          >
            {renderStepContent()}

            {/* Scroll Indicator for Web */}
            {Platform.OS === 'web' && showScrollIndicator && (
              <View style={styles.scrollIndicator}>
                <Ionicons name="chevron-down" size={20} color={colors.primary} />
                <Text style={styles.scrollIndicatorText}>Scroll for more</Text>
              </View>
            )}
          </ScrollView>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
          bounces={Platform.OS === 'ios'}
          alwaysBounceVertical={Platform.OS === 'ios'}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={true}
          nestedScrollEnabled={Platform.OS === 'android'}
        >
          {renderStepContent()}
        </ScrollView>
      )}
    </SafeAreaView>
  );

  function renderStepContent() {
    return (
      <>
        {/* Step 1: Lawyer Selection */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Choose Your Legal Professional</Text>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={colors.textLight} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search lawyers by name, location, or specialization..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* Lawyers List */}
            <FlatList
              data={filteredLawyers}
              renderItem={renderLawyerCard}
              keyExtractor={(item) => item._id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.lawyersList}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Ionicons name="people" size={48} color={colors.textLight} />
                  <Text style={styles.emptyStateText}>No lawyers found</Text>
                  <Text style={styles.emptyStateSubtext}>
                    Try adjusting your search criteria
                  </Text>
                </View>
              }
            />
          </View>
        )}

        {/* Step 2: Case Details */}
        {step === 2 && selectedLawyer && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Case Information</Text>

            {/* Selected Lawyer Summary */}
            <View style={styles.selectedLawyerSummary}>
              <Text style={styles.summaryLabel}>Selected Lawyer:</Text>
              <Text style={styles.summaryValue}>{selectedLawyer.fullName}</Text>
              <Text style={styles.summaryValue}>
                ETB {selectedLawyer.minPriceInETB} • {selectedLawyer.currentWorkingLocation}
              </Text>
            </View>

            {/* Case Form */}
            <View style={styles.formContainer}>
              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Case Title *</Text>
                <TextInput
                  style={GlobalStyles.textInput}
                  placeholder="Brief title for your case"
                  value={caseData.title}
                  onChangeText={(value) => setCaseData(prev => ({ ...prev, title: value }))}
                />
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Case Description *</Text>
                <TextInput
                  style={[GlobalStyles.textInput, styles.textArea]}
                  placeholder="Detailed description of your legal matter"
                  value={caseData.description}
                  onChangeText={(value) => setCaseData(prev => ({ ...prev, description: value }))}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Case Type</Text>
                <TextInput
                  style={GlobalStyles.textInput}
                  placeholder="e.g., Civil, Criminal, Corporate"
                  value={caseData.caseType}
                  onChangeText={(value) => setCaseData(prev => ({ ...prev, caseType: value }))}
                />
              </View>

              {/* Urgency Level */}
              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Urgency Level</Text>
                <View style={styles.optionContainer}>
                  {['Low', 'Normal', 'High', 'Urgent'].map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.optionButton,
                        caseData.urgencyLevel === option && styles.selectedOption
                      ]}
                      onPress={() => setCaseData(prev => ({ ...prev, urgencyLevel: option }))}
                    >
                      <Text style={[
                        styles.optionText,
                        caseData.urgencyLevel === option && styles.selectedOptionText
                      ]}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Contact Method */}
              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Preferred Contact Method</Text>
                <View style={styles.optionContainer}>
                  {['Phone', 'Email', 'In-person'].map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.optionButton,
                        caseData.contactMethod === option && styles.selectedOption
                      ]}
                      onPress={() => setCaseData(prev => ({ ...prev, contactMethod: option }))}
                    >
                      <Text style={[
                        styles.optionText,
                        caseData.contactMethod === option && styles.selectedOptionText
                      ]}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Time Slot Selection */}
              <View style={styles.timeSlotSection}>
                <Text style={styles.sectionSubtitle}>Select Available Time Slot</Text>
                {availability.length > 0 ? (
                  <View style={styles.dateGroupsContainer}>
                    {groupAvailabilityByDate().map((dateGroup, index) => {
                      const date = new Date(dateGroup.date);
                      const formattedDate = date.toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      });

                      return (
                        <View key={index} style={styles.dateGroup}>
                          <Text style={styles.dateGroupHeader}>{formattedDate}</Text>
                          <View style={styles.timeSlotsGrid}>
                            {dateGroup.slots.map((slot) => renderTimeSlot(slot))}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.noAvailability}>
                    <Ionicons name="calendar-outline" size={32} color={colors.textLight} />
                    <Text style={styles.noAvailabilityText}>No availability found</Text>
                    <Text style={styles.noAvailabilitySubtext}>
                      This lawyer hasn't set up availability yet. You can still proceed and they'll contact you.
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.stepActions}>
              <TouchableOpacity
                style={styles.backStepButton}
                onPress={() => setStep(1)}
              >
                <Text style={styles.backStepText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.nextStepButton}
                onPress={() => setStep(3)}
              >
                <Text style={styles.nextStepText}>Next: Documents</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Step 3: Documents */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Upload Supporting Documents</Text>

            {/* Document Upload */}
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={pickDocument}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="cloud-upload" size={24} color={colors.primary} />
                  <Text style={styles.uploadButtonText}>
                    {documents.length > 0 ? `Add Another Document (${documents.length} uploaded)` : 'Add Document'}
                  </Text>
                  <Text style={styles.uploadButtonSubtext}>
                    PDF, Images (Max 10MB each)
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Documents List */}
            {documents.length > 0 && (
              <View style={styles.documentsContainer}>
                <Text style={styles.documentsTitle}>Uploaded Documents ({documents.length})</Text>
                <FlatList
                  data={documents}
                  renderItem={renderDocument}
                  keyExtractor={(item) => item.id}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.documentsList}
                />
              </View>
            )}

            {/* Case Summary */}
            <View style={styles.caseSummary}>
              <Text style={styles.summaryTitle}>Case Summary</Text>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Title:</Text>
                <Text style={styles.summaryValue}>{caseData.title || 'Not specified'}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Lawyer:</Text>
                <Text style={styles.summaryValue}>{selectedLawyer?.fullName}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Time Slot:</Text>
                <Text style={styles.summaryValue}>
                  {selectedSlot ?
                    `${new Date(selectedSlot.availableDate).toLocaleDateString()} ${formatTime(selectedSlot.startTime)} - ${formatTime(selectedSlot.endTime)}` :
                    'To be scheduled'
                  }
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Documents:</Text>
                <Text style={styles.summaryValue}>{documents.length} uploaded</Text>
              </View>
            </View>

            <View style={styles.stepActions}>
              <TouchableOpacity
                style={styles.backStepButton}
                onPress={() => setStep(2)}
              >
                <Text style={styles.backStepText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.createButton, loading && styles.disabledButton]}
                onPress={createCase}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.createButtonText}>Create Case</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl * 2,
  },
  webScrollView: {
    height: '100vh',
    overflow: 'auto',
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'thin',
    scrollbarColor: '#666 #f0f0f0',
    '::-webkit-scrollbar': {
      width: '8px',
    },
    '::-webkit-scrollbar-track': {
      background: '#f0f0f0',
      borderRadius: '4px',
    },
    '::-webkit-scrollbar-thumb': {
      background: '#666',
      borderRadius: '4px',
    },
    '::-webkit-scrollbar-thumb:hover': {
      background: '#333',
    },
  },
  webScrollContent: {
    minHeight: '100vh',
    paddingBottom: spacing.xl * 4,
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    boxSizing: 'border-box',
  },
  webContainer: {
    height: '100vh',
    overflow: 'hidden',
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
  },
  webScrollContainer: {
    flex: 1,
    height: 'calc(100vh - 80px)', // Subtract header height
    overflow: 'hidden',
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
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
  stepIndicator: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
    opacity: 0.3,
  },
  activeStep: {
    opacity: 1,
  },
  stepContainer: {
    padding: spacing.lg,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: 16,
    color: colors.text,
  },
  lawyersList: {
    paddingBottom: spacing.xl,
  },
  lawyerCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    marginBottom: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  lawyerCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  lawyerImageContainer: {
    marginRight: spacing.md,
  },
  lawyerImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  placeholderImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lawyerInfo: {
    flex: 1,
  },
  lawyerName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  lawyerTitle: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: spacing.sm,
  },
  lawyerDetails: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  detailText: {
    fontSize: 12,
    color: colors.textLight,
    marginLeft: spacing.xs,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  priceLabel: {
    fontSize: 12,
    color: colors.textLight,
  },
  selectButton: {
    padding: spacing.xs,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyStateText: {
    fontSize: 18,
    color: colors.textLight,
    marginTop: spacing.md,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  selectedLawyerSummary: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textLight,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    marginTop: spacing.xs / 2,
  },
  formContainer: {
    marginBottom: spacing.lg,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  selectedOption: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    fontSize: 14,
    color: colors.text,
  },
  selectedOptionText: {
    color: colors.white,
  },
  timeSlotSection: {
    marginTop: spacing.lg,
  },
  sectionSubtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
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
  timeSlotText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.primary,
  },
  selectedTimeSlotText: {
    color: colors.white,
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
  stepActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  backStepButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  backStepText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
  },
  nextStepButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  nextStepText: {
    fontSize: 16,
    color: colors.white,
    fontWeight: '600',
  },
  uploadButton: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    marginBottom: spacing.lg,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  uploadButtonText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  uploadButtonSubtext: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
  documentsContainer: {
    marginBottom: spacing.lg,
  },
  documentsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  documentsList: {
    gap: spacing.sm,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  documentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  documentDetails: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  documentName: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  documentSize: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: spacing.xs / 2,
  },
  documentActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  downloadButton: {
    padding: spacing.xs,
  },
  removeButton: {
    padding: spacing.xs,
  },
  caseSummary: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  createButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    backgroundColor: colors.success,
    alignItems: 'center',
  },
  createButtonText: {
    fontSize: 16,
    color: colors.white,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  scrollIndicator: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scrollIndicatorText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
});