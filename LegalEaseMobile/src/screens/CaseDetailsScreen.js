import React, { useState, useEffect, useLayoutEffect } from 'react';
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
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import { caseService, lawyerProfileService, imageUtils } from '../services/api';

export default function CaseDetailsScreen({ navigation, route }) {
  // Hide navigation header for this screen
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);
  const { caseId } = route.params || {};
  const [caseData, setCaseData] = useState(null);
  const [lawyerData, setLawyerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lawyerLoading, setLawyerLoading] = useState(false);

  useEffect(() => {
    if (caseId) {
      fetchCaseDetails();
    }
  }, [caseId]);

  const fetchCaseDetails = async () => {
    try {
      setLoading(true);
      console.log('Fetching case details for ID:', caseId);

      // For now, we'll simulate getting case details
      // In a real app, you'd have an API endpoint to get case by ID
      const response = await caseService.getUserCases();

      if (response.status === 200 && response.data) {
        let casesArray = [];
        if (response.data.cases && Array.isArray(response.data.cases)) {
          casesArray = response.data.cases;
        } else if (Array.isArray(response.data)) {
          casesArray = response.data;
        }

        // Find the specific case
        const foundCase = casesArray.find(c => c._id === caseId);
        if (foundCase) {
          console.log('📋 Found case:', foundCase);
          console.log('📎 Case documents:', foundCase.caseFile);
          console.log('📎 Case documents type:', typeof foundCase.caseFile);
          console.log('📎 Case documents isArray:', Array.isArray(foundCase.caseFile));
          console.log('👨‍⚖️ Lawyer data:', foundCase.lawyer);
          console.log('👨‍⚖️ Lawyer ID:', foundCase.lawyer?._id);
          console.log('👨‍⚖️ Lawyer fullName:', foundCase.lawyer?.fullName);

          // Ensure caseFile is always an array
          const caseWithProperDocuments = {
            ...foundCase,
            caseFile: Array.isArray(foundCase.caseFile) ? foundCase.caseFile : []
          };

          setCaseData(caseWithProperDocuments);

          // Fetch lawyer details if we have lawyer data
          if (foundCase.lawyer && foundCase.lawyer._id) {
            fetchLawyerDetails(foundCase.lawyer._id);
          } else {
            console.log('⚠️ No lawyer assigned to this case');
            setLawyerData(null);
          }
        } else {
          console.log('❌ Case not found with ID:', caseId);
          console.log('📋 Available cases:', casesArray.map(c => ({ id: c._id, title: c.caseTitle })));
          Alert.alert('Error', 'Case not found');
          navigation.goBack();
        }
      }
    } catch (error) {
      console.error('Error fetching case details:', error);
      Alert.alert('Error', 'Failed to load case details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const fetchLawyerDetails = async (lawyerId) => {
    try {
      setLawyerLoading(true);
      console.log('Fetching lawyer details for ID:', lawyerId);

      const response = await lawyerProfileService.getProfileById(lawyerId);
      console.log('Lawyer API Response:', response.status, response.data);

      if (response.status === 200 && response.data) {
        console.log('Setting lawyer data:', response.data);
        setLawyerData(response.data);
      } else {
        console.log('No lawyer data received from API');
        setLawyerData(null);
      }
    } catch (error) {
      console.error('Error fetching lawyer details:', error);
      console.error('Error details:', error.response?.data || error.message);
      setLawyerData(null);
      // Don't show error alert for lawyer details, just log it
    } finally {
      setLawyerLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending': return colors.warning;
      case 'active': case 'in progress': return colors.primary;
      case 'completed': case 'closed': return colors.success;
      default: return colors.textLight;
    }
  };

  const downloadDocument = async (document) => {
    try {
      console.log('Downloading document:', document);

      if (Platform.OS === 'web') {
        // For web, handle different URL types
        if (document.uri) {
          if (document.uri.startsWith('blob:')) {
            // Handle blob URLs directly - no need to fetch
            if (typeof window !== 'undefined' && window.document) {
              const link = window.document.createElement('a');
              link.href = document.uri;
              link.download = document.name || document.filename || 'document';
              link.style.display = 'none'; // Hide the link
              window.document.body.appendChild(link);

              // Add event listeners for better feedback
              link.onclick = () => {
                console.log('Download initiated for:', document.name);
              };

              link.click();
              window.document.body.removeChild(link);

              // Show success message with file location info
              Alert.alert(
                'Download Started',
                `Downloading "${document.name || 'document'}" to your Downloads folder.\n\nFile size: ${(document.size / 1024 / 1024).toFixed(2)} MB`,
                [{ text: 'OK' }]
              );
            } else {
              window.open(document.uri, '_blank');
              Alert.alert('Info', 'Document opened in new tab');
            }
          } else if (document.uri.startsWith('http')) {
            // Handle regular HTTP URLs
            if (typeof window !== 'undefined' && window.document) {
              const link = window.document.createElement('a');
              link.href = document.uri;
              link.download = document.name || document.filename || 'document';
              link.target = '_blank';
              link.style.display = 'none'; // Hide the link
              window.document.body.appendChild(link);

              // Add event listeners for better feedback
              link.onclick = () => {
                console.log('Download initiated for:', document.name);
              };

              link.click();
              window.document.body.removeChild(link);

              // Show success message with file location info
              Alert.alert(
                'Download Started',
                `Downloading "${document.name || 'document'}" to your Downloads folder.\n\nFile size: ${(document.size / 1024 / 1024).toFixed(2)} MB`,
                [{ text: 'OK' }]
              );
            } else {
              window.open(document.uri, '_blank');
              Alert.alert('Info', 'Document opened in new tab');
            }
          } else {
            // Handle other URL types
            if (typeof window !== 'undefined') {
              window.open(document.uri, '_blank');
            }
            Alert.alert('Info', 'Document opened in new tab');
          }
        } else {
          Alert.alert('Error', 'Document URL not available for download');
        }
      } else {
        // For mobile, use Sharing
        if (document.uri && document.uri.startsWith('http')) {
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(document.uri, {
              mimeType: document.type || document.mimeType || 'application/octet-stream',
              dialogTitle: `Download ${document.name || document.filename || 'Document'}`,
            });
            Alert.alert('Success', 'Document shared successfully');
          } else {
            Alert.alert('Error', 'Sharing is not available on this device');
          }
        } else {
          Alert.alert('Error', 'Document not available for download');
        }
      }
    } catch (error) {
      console.error('Error downloading document:', error);
      Alert.alert('Error', 'Failed to download document. Please try again.');
    }
  };

  const renderDocument = ({ item: document, index }) => {
    console.log('🎯 Rendering document:', index, document);
    return (
      <View style={styles.documentItem}>
        <View style={styles.documentInfo}>
          <Ionicons name="document" size={24} color={colors.primary} />
          <View style={styles.documentDetails}>
            <Text style={styles.documentName} numberOfLines={1}>
              {document.name || document.filename || `Document ${index + 1}`}
            </Text>
            <Text style={styles.documentSize}>
              {document.size ? `${(document.size / 1024 / 1024).toFixed(2)} MB` : 'Size unknown'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.downloadButton}
          onPress={() => downloadDocument(document)}
        >
          <Ionicons name="download" size={20} color={colors.primary} />
          <Text style={styles.downloadButtonText}>Download</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading case details...</Text>
      </SafeAreaView>
    );
  }

  if (!caseData) {
    return (
      <SafeAreaView style={GlobalStyles.centerContainer}>
        <Ionicons name="alert-circle" size={64} color={colors.danger} />
        <Text style={styles.errorTitle}>Case Not Found</Text>
        <Text style={styles.errorText}>The requested case could not be found.</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const ContainerComponent = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <ContainerComponent style={[styles.container, Platform.OS === 'web' && styles.webContainer]}>
      {/* Header */}
      <View style={[styles.header, Platform.OS === 'web' && styles.webHeader]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, Platform.OS === 'web' && styles.webHeaderTitle]}>Case Details</Text>
        <View style={{ width: 24 }} />
      </View>

      {Platform.OS === 'web' ? (
        <div style={styles.webScrollContainer}>
          <div style={styles.webScrollContent}>
            {renderCaseContent()}
          </div>
        </div>
      ) : (
        <ScrollView
          style={styles.mobileScrollView}
          contentContainerStyle={styles.mobileScrollContent}
          showsVerticalScrollIndicator={true}
          bounces={true}
          alwaysBounceVertical={true}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={true}
        >
          {renderCaseContent()}
        </ScrollView>
      )}
    </ContainerComponent>
  );

  function renderCaseContent() {
    return (
      <>
        {/* Case Status */}
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(caseData.status) }]}>
            <Text style={styles.statusText}>{caseData.status || 'Pending'}</Text>
          </View>
        </View>

        {/* Case Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Case Information</Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Title:</Text>
              <Text style={styles.infoValue}>{caseData.caseTitle || caseData.title}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Type:</Text>
              <Text style={styles.infoValue}>{caseData.caseType || 'General'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Created:</Text>
              <Text style={styles.infoValue}>{formatDate(caseData.createdAt || Date.now())}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Urgency:</Text>
              <Text style={styles.infoValue}>{caseData.urgencyLevel || 'Normal'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Contact Method:</Text>
              <Text style={styles.infoValue}>{caseData.contactMethod || 'Phone'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Last Updated:</Text>
              <Text style={styles.infoValue}>{formatDate(caseData.updatedAt || caseData.createdAt || Date.now())}</Text>
            </View>

            {caseData.client && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Client:</Text>
                <Text style={styles.infoValue}>
                  {`${caseData.client.firstName || ''} ${caseData.client.middleName || ''} ${caseData.client.lastName || ''}`.trim() || 'Client info not available'}
                </Text>
              </View>
            )}
          </View>

          {/* Case Description */}
          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionLabel}>Description:</Text>
            <Text style={styles.descriptionText}>
              {caseData.caseDiscription || caseData.description || 'No description provided.'}
            </Text>
          </View>
        </View>

        {/* Assigned Lawyer */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Assigned Lawyer</Text>

          {lawyerLoading ? (
            <View style={styles.lawyerLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingText}>Loading lawyer information...</Text>
            </View>
          ) : lawyerData ? (
            <View style={styles.lawyerCard}>
              {console.log('Rendering lawyer data:', lawyerData)}
              <View style={styles.lawyerHeader}>
                <View style={styles.lawyerImageContainer}>
                  {imageUtils.isValidImageUrl(lawyerData.profileImage) ? (
                    <Image
                      source={imageUtils.getImageSource(lawyerData.profileImage)}
                      style={styles.lawyerImage}
                      onError={(error) => imageUtils.logImageError(lawyerData.fullName, error)}
                      onLoad={() => imageUtils.logImageSuccess(lawyerData.fullName)}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.placeholderImage}>
                      <Ionicons name="person" size={30} color={colors.textLight} />
                    </View>
                  )}
                </View>
                <View style={styles.lawyerInfo}>
                  <Text style={styles.lawyerName}>{lawyerData.fullName || 'Lawyer Name'}</Text>
                  <Text style={styles.lawyerTitle}>Licensed Legal Professional</Text>
                  <View style={styles.lawyerDetails}>
                    <View style={styles.detailItem}>
                      <Ionicons name="briefcase" size={14} color={colors.primary} />
                      <Text style={styles.detailText}>{lawyerData.YearsOfExperience || 'N/A'} years experience</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Ionicons name="location" size={14} color={colors.primary} />
                      <Text style={styles.detailText}>{lawyerData.currentWorkingLocation || 'Location not set'}</Text>
                    </View>
                    {lawyerData.specialization && (
                      <View style={styles.detailItem}>
                        <Ionicons name="school" size={14} color={colors.primary} />
                        <Text style={styles.detailText}>{lawyerData.specialization}</Text>
                      </View>
                    )}
                  </View>
                  {lawyerData.bio && (
                    <Text style={styles.lawyerBio} numberOfLines={2}>
                      {lawyerData.bio}
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.lawyerFooter}>
                <View style={styles.priceContainer}>
                  <Text style={styles.priceText}>ETB {lawyerData.minPriceInETB || 'N/A'}</Text>
                  <Text style={styles.priceLabel}>Consultation Fee</Text>
                </View>
                <TouchableOpacity
                  style={styles.contactButton}
                  onPress={() => {
                    // Navigate to lawyer details or contact
                    Alert.alert('Contact Lawyer', 'Contact functionality will be implemented soon.');
                  }}
                >
                  <Ionicons name="call" size={16} color={colors.white} />
                  <Text style={styles.contactButtonText}>Contact</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.noLawyerCard}>
              <Ionicons name="person-circle-outline" size={48} color={colors.textLight} />
              <Text style={styles.noLawyerText}>
                {caseData.lawyer ? 'Lawyer information not available' : 'No lawyer assigned yet'}
              </Text>
              <Text style={styles.noLawyerSubtext}>
                {caseData.lawyer
                  ? 'The assigned lawyer details will be updated soon.'
                  : 'Your case is being reviewed. A lawyer will be assigned soon.'
                }
              </Text>
            </View>
          )}
        </View>

        {/* Documents */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Documents</Text>

          {caseData.caseFile && Array.isArray(caseData.caseFile) && caseData.caseFile.length > 0 ? (
            <FlatList
              data={caseData.caseFile}
              keyExtractor={(item, index) => item.id || item._id || index.toString()}
              renderItem={renderDocument}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
              scrollEnabled={false} // Disable FlatList scrolling since parent ScrollView handles it
              ListEmptyComponent={
                <View style={styles.noDocuments}>
                  <Ionicons name="document-outline" size={48} color={colors.textLight} />
                  <Text style={styles.noDocumentsText}>No documents attached</Text>
                  <Text style={styles.noDocumentsSubtext}>
                    Documents uploaded during case creation will appear here.
                  </Text>
                </View>
              }
            />
          ) : (
            <View style={styles.noDocuments}>
              <Ionicons name="document-outline" size={48} color={colors.textLight} />
              <Text style={styles.noDocumentsText}>No documents attached</Text>
              <Text style={styles.noDocumentsSubtext}>
                Documents uploaded during case creation will appear here.
              </Text>
            </View>
          )}
        </View>

        {/* Appointment Details */}
        {caseData.appointmentTime && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Appointment Details</Text>
            <View style={styles.appointmentCard}>
              <View style={styles.appointmentInfo}>
                <Ionicons name="calendar" size={24} color={colors.primary} />
                <View style={styles.appointmentDetails}>
                  <Text style={styles.appointmentDate}>
                    {caseData.appointmentTime.availableDate ?
                      new Date(caseData.appointmentTime.availableDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      }) : 'Date not set'
                    }
                  </Text>
                  <Text style={styles.appointmentTime}>
                    {caseData.appointmentTime.startTime && caseData.appointmentTime.endTime ?
                      `${formatTime(caseData.appointmentTime.startTime)} - ${formatTime(caseData.appointmentTime.endTime)}` :
                      'Time not set'
                    }
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </>
    );
  }

  function formatTime(timeString) {
    if (!timeString) return 'N/A';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  webContainer: {
    height: '100vh',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  webScrollView: {
    flex: 1,
    height: 'calc(100vh - 80px)', // Subtract header height
    overflow: 'auto',
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'thin',
    scrollbarColor: `${colors.primary} ${colors.light}`,
    position: 'relative',
    scrollBehavior: 'smooth',
    maxHeight: 'calc(100vh - 80px)',
    minHeight: 'calc(100vh - 80px)',
  },
  mobileScrollView: {
    flex: 1,
  },
  '@global': Platform.OS === 'web' ? {
    '::-webkit-scrollbar': {
      width: '8px',
    },
    '::-webkit-scrollbar-track': {
      background: colors.light,
      borderRadius: '4px',
    },
    '::-webkit-scrollbar-thumb': {
      background: colors.primary,
      borderRadius: '4px',
    },
    '::-webkit-scrollbar-thumb:hover': {
      background: colors.primaryDark,
    },
  } : {},
  webScrollContainer: {
    flex: 1,
    height: 'calc(100vh - 80px)',
    overflow: 'auto',
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'thin',
    scrollbarColor: `${colors.primary} ${colors.light}`,
  },
  webScrollContent: {
    minHeight: '120%', // Ensure content is taller than viewport
    paddingBottom: spacing.xl * 4,
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    boxSizing: 'border-box',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  webHeader: {
    position: 'sticky',
    top: 0,
    zIndex: 1000,
  },
  webHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  mobileScrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl * 2,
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
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl * 2,
    minHeight: '100%',
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  errorText: {
    fontSize: 16,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    marginTop: spacing.lg,
  },
  backButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '500',
  },
  statusSection: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    marginBottom: spacing.sm,
  },
  statusText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  caseId: {
    fontSize: 12,
    color: colors.textLight,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  descriptionSection: {
    marginTop: spacing.md,
  },
  descriptionLabel: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  descriptionText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  lawyerCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  lawyerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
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
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs / 2,
  },
  lawyerTitle: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: spacing.sm,
  },
  lawyerBio: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  lawyerDetails: {
    flexDirection: 'row',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  detailText: {
    fontSize: 12,
    color: colors.textLight,
    marginLeft: spacing.xs / 2,
  },
  lawyerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceContainer: {
    alignItems: 'flex-start',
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
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
  },
  contactButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
    marginLeft: spacing.xs,
  },
  noLawyerCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  noLawyerText: {
    fontSize: 16,
    color: colors.textLight,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  noLawyerSubtext: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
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
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 6,
  },
  downloadButtonText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
    marginLeft: spacing.xs,
  },
  noDocuments: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  noDocumentsText: {
    fontSize: 16,
    color: colors.textLight,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  noDocumentsSubtext: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  appointmentCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  appointmentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appointmentDetails: {
    marginLeft: spacing.md,
    flex: 1,
  },
  appointmentDate: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  appointmentTime: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  lawyerLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  noLawyerContainer: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.light,
    borderRadius: 12,
    marginVertical: spacing.md,
  },
  noLawyerText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  noLawyerSubtext: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 20,
  },
});