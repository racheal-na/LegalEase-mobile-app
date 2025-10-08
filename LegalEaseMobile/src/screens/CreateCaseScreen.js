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
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { caseService } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import DocumentUpload from '../components/DocumentUpload';
import DocumentViewer from '../components/DocumentViewer';
import DateTimePicker from '../components/DateTimePicker';

export default function CreateCaseScreen({ route, navigation }) {
  const { lawyerId, lawyerName, lawyerPrice, selectedSlot } = route.params || {};
  
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [selectedDateTime, setSelectedDateTime] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    caseType: '',
    urgencyLevel: 'Medium',
    contactMethod: 'Phone',
    preferredDate: '',
    additionalNotes: ''
  });

  const caseTypes = [
    'Civil Law',
    'Criminal Law',
    'Corporate Law',
    'Family Law',
    'Real Estate Law',
    'Employment Law',
    'Immigration Law',
    'Other'
  ];

  const urgencyLevels = ['Low', 'Medium', 'High', 'Urgent'];
  const contactMethods = ['Phone', 'Email', 'In-Person', 'Video Call'];

  useEffect(() => {
    console.log('CreateCase screen loaded with params:', { lawyerId, lawyerName, lawyerPrice, selectedSlot });
    
    // If a slot is pre-selected, use it
    if (selectedSlot) {
      setSelectedDateTime({
        date: selectedSlot.date,
        time: selectedSlot.startTime
      });
      console.log('Pre-selected slot:', selectedSlot);
    }
  }, []);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleDocumentsChange = (newDocuments) => {
    setDocuments(newDocuments);
    console.log('Documents updated:', newDocuments.length);
  };

  const handleDateTimeSelect = (dateTime) => {
    setSelectedDateTime(dateTime);
    console.log('DateTime selected:', dateTime);
  };

  const handleSubmit = async () => {
    // Validate required fields
    if (!formData.title.trim()) {
      Alert.alert('Validation Error', 'Please enter a case title');
      return;
    }

    if (!formData.description.trim()) {
      Alert.alert('Validation Error', 'Please enter a case description');
      return;
    }

    if (!formData.caseType) {
      Alert.alert('Validation Error', 'Please select a case type');
      return;
    }

    setLoading(true);

    try {
      console.log('Creating case with data:', {
        ...formData,
        lawyerId,
        lawyerName
      });

      const caseData = {
        caseTitle: formData.title.trim(),
        caseDiscription: formData.description.trim(),
        caseType: formData.caseType,
        lawyerId: lawyerId,
        appointmentTime: selectedDateTime ? selectedDateTime.time : null,
        caseFile: documents.length > 0 ? documents.map(doc => ({
          name: doc.name,
          type: doc.type,
          size: doc.size,
          uri: doc.uri
        })) : [], // Send documents as array of objects
        // Additional fields for mobile app reference
        urgencyLevel: formData.urgencyLevel,
        contactMethod: formData.contactMethod,
        preferredDate: selectedDateTime ? new Date(`${selectedDateTime.date.split('T')[0]}T${selectedDateTime.time}:00`).toISOString() : null,
        appointmentDate: selectedDateTime ? selectedDateTime.date : null,
        additionalNotes: formData.additionalNotes.trim(),
        lawyerName: lawyerName,
        consultationFee: lawyerPrice,
        status: 'Pending',
        documents: documents.map(doc => ({
          name: doc.name,
          type: doc.type,
          size: doc.size,
          uri: doc.uri
        })),
        documentsCount: documents.length
      };

      console.log('Submitting case data:', caseData);

      const response = await caseService.createCase(caseData);
      
      console.log('Case creation response:', response.status);

      if (response.status === 200 || response.status === 201) {
        Alert.alert(
          '🎉 Case Created Successfully!',
          `Your case "${formData.title}" has been created and assigned to ${lawyerName}.\n\n` +
          `📋 Case Type: ${formData.caseType}\n` +
          `⏰ Urgency: ${formData.urgencyLevel}\n` +
          `📞 Contact Method: ${formData.contactMethod}\n\n` +
          `${lawyerName} will review your case and contact you soon via ${formData.contactMethod.toLowerCase()}.`,
          [
            {
              text: 'View My Cases',
              onPress: () => {
                navigation.navigate('UserTabs', {
                  screen: 'My Cases'
                });
              }
            },
            {
              text: 'Create Another',
              onPress: () => {
                navigation.replace('CreateCase', {
                  lawyerId,
                  lawyerName,
                  lawyerPrice
                });
              },
              style: 'default'
            },
            {
              text: 'Done',
              onPress: () => {
                navigation.goBack();
              },
              style: 'cancel'
            }
          ]
        );
      } else {
        throw new Error('Failed to create case');
      }

    } catch (error) {
      console.error('Error creating case:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });

      let errorMessage = 'Failed to create case. Please try again.';
      let errorTitle = 'Error';

      if (error.response?.status === 401) {
        errorTitle = 'Authentication Required';
        errorMessage = 'Please log in to create a case.';
      } else if (error.response?.status === 400) {
        errorTitle = 'Invalid Information';
        errorMessage = 'Please check your case details and try again. Make sure all required fields are filled.';
      } else if (error.response?.status === 403) {
        errorTitle = 'Access Denied';
        errorMessage = 'You don\'t have permission to create cases with this lawyer.';
      } else if (error.response?.status === 404) {
        errorTitle = 'Lawyer Not Found';
        errorMessage = 'The selected lawyer is no longer available. Please choose another lawyer.';
      } else if (error.response?.status === 409) {
        errorTitle = 'Time Slot Unavailable';
        errorMessage = 'The selected time slot is no longer available. Please choose a different time.';
      } else if (error.response?.status === 500) {
        errorTitle = 'Server Error';
        errorMessage = 'Our servers are experiencing issues. Please try again in a few minutes.';
      } else if (error.message?.includes('Network Error')) {
        errorTitle = 'Connection Problem';
        errorMessage = 'Please check your internet connection and try again.';
      }

      Alert.alert(errorTitle, errorMessage, [
        {
          text: 'Try Again',
          onPress: () => {
            // User can try again, form data is preserved
          }
        },
        {
          text: 'Cancel',
          onPress: () => {
            navigation.goBack();
          },
          style: 'cancel'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={GlobalStyles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Create New Case</Text>
            {lawyerName && (
              <View style={styles.lawyerInfo}>
                <Ionicons name="person-circle" size={20} color={colors.primary} />
                <Text style={styles.lawyerText}>Assigning to: {lawyerName}</Text>
              </View>
            )}
          </View>

          {/* Case Title */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Case Title *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter a brief title for your case"
              value={formData.title}
              onChangeText={(value) => handleInputChange('title', value)}
              maxLength={100}
            />
          </View>

          {/* Case Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Case Description *</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              placeholder="Describe your legal issue in detail..."
              value={formData.description}
              onChangeText={(value) => handleInputChange('description', value)}
              multiline
              numberOfLines={4}
              maxLength={500}
            />
          </View>

          {/* Case Type */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Case Type *</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={caseTypes}
              keyExtractor={(item) => item}
              renderItem={({ item: type }) => (
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    formData.caseType === type && styles.optionButtonSelected
                  ]}
                  onPress={() => handleInputChange('caseType', type)}
                >
                  <Text style={[
                    styles.optionText,
                    formData.caseType === type && styles.optionTextSelected
                  ]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={{ width: spacing.sm }} />}
            />
          </View>

          {/* Urgency Level */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Urgency Level</Text>
            <View style={styles.rowContainer}>
              {urgencyLevels.map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.smallOptionButton,
                    formData.urgencyLevel === level && styles.optionButtonSelected
                  ]}
                  onPress={() => handleInputChange('urgencyLevel', level)}
                >
                  <Text style={[
                    styles.smallOptionText,
                    formData.urgencyLevel === level && styles.optionTextSelected
                  ]}>
                    {level}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Preferred Contact Method */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Preferred Contact Method</Text>
            <View style={styles.rowContainer}>
              {contactMethods.map((method) => (
                <TouchableOpacity
                  key={method}
                  style={[
                    styles.smallOptionButton,
                    formData.contactMethod === method && styles.optionButtonSelected
                  ]}
                  onPress={() => handleInputChange('contactMethod', method)}
                >
                  <Text style={[
                    styles.smallOptionText,
                    formData.contactMethod === method && styles.optionTextSelected
                  ]}>
                    {method}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Date Time Picker */}
          <DateTimePicker 
            lawyerId={lawyerId}
            onDateTimeSelect={handleDateTimeSelect}
            selectedDateTime={selectedDateTime}
          />

          {/* Additional Notes */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Additional Notes</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              placeholder="Any additional information or special requests..."
              value={formData.additionalNotes}
              onChangeText={(value) => handleInputChange('additionalNotes', value)}
              multiline
              numberOfLines={3}
              maxLength={300}
            />
          </View>

          {/* Document Upload */}
          <DocumentUpload 
            onDocumentsChange={handleDocumentsChange}
            maxFiles={5}
            acceptedTypes={['application/pdf', 'image/*', 'text/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']}
          />

          {/* Document Viewer */}
          {documents.length > 0 && (
            <DocumentViewer 
              documents={documents}
              title="Uploaded Documents"
            />
          )}

          {/* Consultation Fee Info */}
          {lawyerPrice && (
            <View style={styles.feeInfo}>
              <Ionicons name="cash-outline" size={20} color={colors.primary} />
              <Text style={styles.feeText}>
                Consultation Fee: ETB {lawyerPrice}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Submit Button */}
        <View style={styles.submitContainer}>
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color={colors.white} />
                <Text style={styles.submitButtonText}>Create Case</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  lawyerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    padding: spacing.sm,
    borderRadius: 8,
  },
  lawyerText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    marginLeft: spacing.sm,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  rowContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionButton: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  optionButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    fontSize: 14,
    color: colors.text,
  },
  optionTextSelected: {
    color: colors.white,
    fontWeight: '500',
  },
  smallOptionButton: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  smallOptionText: {
    fontSize: 12,
    color: colors.text,
  },
  feeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary,
    padding: spacing.md,
    borderRadius: 8,
    marginTop: spacing.md,
  },
  feeText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  submitContainer: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  submitButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
  },
  submitButtonDisabled: {
    backgroundColor: colors.textLight,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
});
