import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  FlatList,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { caseService } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import { useFocusEffect } from '@react-navigation/native';

export default function LawyerCasesManagementScreen({ navigation }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [caseDetailModalVisible, setCaseDetailModalVisible] = useState(false);
  const [documentModalVisible, setDocumentModalVisible] = useState(false);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('All');

  const statusOptions = ['All', 'Pending', 'Active', 'In Progress', 'Completed', 'Closed'];
  const statusColors = {
    'Pending': colors.warning,
    'Active': colors.primary,
    'In Progress': colors.primary,
    'Completed': colors.success,
    'Closed': colors.textLight,
  };

  const fetchCases = async () => {
    try {
      console.log('🔍 Fetching lawyer cases...');
      console.log('📡 Calling caseService.getLawyerCases()');

      const response = await caseService.getLawyerCases();

      console.log('📥 Response received:', {
        status: response.status,
        dataKeys: Object.keys(response.data || {}),
        hasCases: !!(response.data?.cases),
        casesCount: response.data?.cases?.length || 0
      });

      if (response.status === 200 && response.data) {
        // Handle different response structures
        let casesArray = [];
        if (response.data.cases && Array.isArray(response.data.cases)) {
          casesArray = response.data.cases;
          console.log('✅ Found cases array in response.data.cases');
        } else if (Array.isArray(response.data)) {
          casesArray = response.data;
          console.log('✅ Found cases array directly in response.data');
        } else {
          console.log('⚠️ No cases array found in response');
        }

        // Sort cases by creation date (newest first)
        const sortedCases = casesArray.sort((a, b) =>
          new Date(b.createdAt || Date.now()) - new Date(a.createdAt || Date.now())
        );

        setCases(sortedCases);
        console.log(`✅ Successfully loaded ${sortedCases.length} cases for lawyer`);
        console.log('📋 Sample case:', sortedCases[0] ? {
          id: sortedCases[0]._id,
          title: sortedCases[0].caseTitle || sortedCases[0].title,
          status: sortedCases[0].status
        } : 'No cases');
      } else {
        console.log('⚠️ Response status not 200 or no data');
        setCases([]);
      }
    } catch (error) {
      console.error('❌ Error fetching lawyer cases:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url
      });

      if (error.response?.status === 401) {
        Alert.alert('Authentication Error', 'Please login again to view your cases.');
      } else if (error.response?.status === 404) {
        Alert.alert('No Cases Found', 'You don\'t have any cases assigned yet.');
      } else {
        Alert.alert('Error', 'Failed to load cases. Please try again.');
      }
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchCases();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchCases();
    }, [])
  );

  const getFilteredCases = () => {
    console.log('🔍 Filtering cases:', {
      totalCases: cases.length,
      filterStatus,
      casesData: cases.map(c => ({ id: c._id, status: c.status, title: c.caseTitle }))
    });

    if (filterStatus === 'All') {
      console.log('✅ Returning all cases:', cases.length);
      return cases;
    }

    const filtered = cases.filter(caseItem => caseItem.status === filterStatus);
    console.log(`✅ Filtered to ${filtered.length} cases with status "${filterStatus}"`);
    return filtered;
  };

  const updateCaseStatus = async (caseId, newStatus) => {
    setStatusUpdateLoading(true);
    try {
      const response = await caseService.updateCase(caseId, { status: newStatus });
      
      if (response.status === 200) {
        // Update the case in local state
        setCases(prevCases => 
          prevCases.map(caseItem => 
            caseItem._id === caseId 
              ? { ...caseItem, status: newStatus }
              : caseItem
          )
        );
        
        // Update selected case if it's the one being updated
        if (selectedCase && selectedCase._id === caseId) {
          setSelectedCase(prev => ({ ...prev, status: newStatus }));
        }
        
        Alert.alert('Success', 'Case status updated successfully!');
      } else {
        throw new Error('Failed to update status');
      }
    } catch (error) {
      console.error('Error updating case status:', error);
      Alert.alert('Error', 'Failed to update case status. Please try again.');
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  const handleStatusUpdate = (caseItem) => {
    const availableStatuses = statusOptions.filter(status => status !== 'All' && status !== caseItem.status);
    
    Alert.alert(
      'Update Case Status',
      `Current status: ${caseItem.status}\nSelect new status:`,
      [
        ...availableStatuses.map(status => ({
          text: status,
          onPress: () => updateCaseStatus(caseItem._id, status)
        })),
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const openCaseDetails = (caseItem) => {
    setSelectedCase(caseItem);
    setCaseDetailModalVisible(true);
  };

  const openDocuments = (caseItem) => {
    setSelectedCase(caseItem);
    setDocumentModalVisible(true);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    return statusColors[status] || colors.textLight;
  };

  const renderCaseCard = ({ item: caseItem, index }) => {
    console.log(`🎯 Rendering case ${index + 1}:`, {
      id: caseItem._id,
      title: caseItem.caseTitle || caseItem.title,
      client: caseItem.client,
      status: caseItem.status,
      hasDescription: !!(caseItem.caseDiscription || caseItem.description)
    });

    return (
      <View style={styles.caseCard}>
        <View style={styles.caseHeader}>
          <View style={styles.caseInfo}>
            <Text style={styles.caseTitle} numberOfLines={2}>
              {caseItem.caseTitle || caseItem.title || 'Untitled Case'}
            </Text>
            <Text style={styles.caseClient}>
              Client: {caseItem.client ?
                `${caseItem.client.firstName || ''} ${caseItem.client.middleName || ''} ${caseItem.client.lastName || ''}`.trim() || 'Unknown Client'
                : 'Unknown Client'}
            </Text>
            <Text style={styles.caseType}>
              {caseItem.caseType || 'General'} • {formatDate(caseItem.createdAt || Date.now())}
            </Text>
          </View>
          <View style={styles.caseStatus}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(caseItem.status || 'Pending') }]}>
              <Text style={styles.statusText}>{caseItem.status || 'Pending'}</Text>
            </View>
            <Text style={styles.urgencyText}>
              {caseItem.urgencyLevel || 'Medium'} Priority
            </Text>
          </View>
        </View>

        <View style={styles.caseActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => openCaseDetails(caseItem)}
          >
            <Ionicons name="eye" size={16} color={colors.primary} />
            <Text style={styles.actionButtonText}>Details</Text>
          </TouchableOpacity>

          {caseItem.documents && caseItem.documents.length > 0 && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => openDocuments(caseItem)}
            >
              <Ionicons name="document-text" size={16} color={colors.success} />
              <Text style={styles.actionButtonText}>
                Documents ({caseItem.documentsCount || caseItem.documents.length})
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionButton, styles.statusButton]}
            onPress={() => handleStatusUpdate(caseItem)}
            disabled={statusUpdateLoading}
          >
            <Ionicons name="refresh" size={16} color={colors.warning} />
            <Text style={[styles.actionButtonText, { color: colors.warning }]}>Status</Text>
          </TouchableOpacity>
        </View>

        {(caseItem.caseDiscription || caseItem.description) && (
          <View style={styles.caseDescription}>
            <Text style={styles.descriptionText} numberOfLines={3}>
              {caseItem.caseDiscription || caseItem.description}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderDocument = ({ item: document, index }) => (
    <View style={styles.documentItem}>
      <View style={styles.documentInfo}>
        <Ionicons name="document-text" size={24} color={colors.primary} />
        <View style={styles.documentDetails}>
          <Text style={styles.documentName}>{document.name}</Text>
          <Text style={styles.documentSize}>
            {document.size ? `${(document.size / 1024).toFixed(1)} KB` : 'Unknown size'}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.documentAction}
        onPress={() => {
          if (document.uri) {
            Linking.openURL(document.uri).catch(err => 
              Alert.alert('Error', 'Cannot open this document')
            );
          } else {
            Alert.alert('Info', 'Document file not accessible');
          }
        }}
      >
        <Ionicons name="open-outline" size={16} color={colors.primary} />
      </TouchableOpacity>
    </View>
  );

  const filteredCases = getFilteredCases();

  // Debug: Log the final filtered cases
  console.log('🎯 Final filteredCases for FlatList:', {
    count: filteredCases.length,
    data: filteredCases.map(c => ({
      id: c._id,
      title: c.caseTitle || c.title,
      status: c.status,
      client: c.client?.firstName
    }))
  });

  if (loading) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading cases...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={GlobalStyles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Cases</Text>
        <Text style={styles.headerSubtitle}>{filteredCases.length} cases</Text>
      </View>

      {/* Filter Bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
        {statusOptions.map((status) => (
          <TouchableOpacity
            key={status}
            style={[
              styles.filterButton,
              filterStatus === status && styles.filterButtonSelected
            ]}
            onPress={() => setFilterStatus(status)}
          >
            <Text style={[
              styles.filterButtonText,
              filterStatus === status && styles.filterButtonTextSelected
            ]}>
              {status}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Cases List */}
      <FlatList
        data={filteredCases}
        renderItem={renderCaseCard}
        keyExtractor={(item) => item._id || item.id || `case-${Math.random()}`}
        style={styles.casesList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => {
          console.log('📭 ListEmptyComponent rendered - no cases to display');
          console.log('📊 Current filteredCases:', filteredCases);
          console.log('🎯 Current filterStatus:', filterStatus);

          return (
            <View style={styles.emptyState}>
              <Ionicons name="briefcase-outline" size={64} color={colors.textLight} />
              <Text style={styles.emptyStateTitle}>
                {filterStatus === 'All' ? 'No Cases Yet' : `No ${filterStatus} Cases`}
              </Text>
              <Text style={styles.emptyStateText}>
                {filterStatus === 'All'
                  ? 'You don\'t have any cases assigned yet. Cases will appear here when clients book consultations with you.'
                  : `You don't have any cases with "${filterStatus}" status.`
                }
              </Text>
              {filterStatus !== 'All' && (
                <TouchableOpacity
                  style={styles.clearFilterButton}
                  onPress={() => setFilterStatus('All')}
                >
                  <Text style={styles.clearFilterButtonText}>Show All Cases</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
        ListHeaderComponent={() => {
          console.log('📋 ListHeaderComponent - cases data:', {
            totalCases: cases.length,
            filteredCases: filteredCases.length,
            currentFilter: filterStatus
          });
          return null; // No header needed, just for debugging
        }}
      />

      {/* Case Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={caseDetailModalVisible}
        onRequestClose={() => setCaseDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Case Details</Text>
              <TouchableOpacity onPress={() => setCaseDetailModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedCase && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailTitle}>Case Information</Text>
                  <Text style={styles.detailLabel}>Title:</Text>
                  <Text style={styles.detailValue}>{selectedCase.caseTitle || selectedCase.title}</Text>

                  <Text style={styles.detailLabel}>Description:</Text>
                  <Text style={styles.detailValue}>{selectedCase.caseDiscription || selectedCase.description}</Text>

                  <Text style={styles.detailLabel}>Type:</Text>
                  <Text style={styles.detailValue}>{selectedCase.caseType}</Text>
                  
                  <Text style={styles.detailLabel}>Status:</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedCase.status) }]}>
                    <Text style={styles.statusText}>{selectedCase.status}</Text>
                  </View>
                  
                  <Text style={styles.detailLabel}>Priority:</Text>
                  <Text style={styles.detailValue}>{selectedCase.urgencyLevel || 'Medium'}</Text>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailTitle}>Client Information</Text>
                  <Text style={styles.detailLabel}>Name:</Text>
                  <Text style={styles.detailValue}>
                    {selectedCase.client ?
                      `${selectedCase.client.firstName || ''} ${selectedCase.client.middleName || ''} ${selectedCase.client.lastName || ''}`.trim() || 'Not provided'
                      : selectedCase.clientName || 'Not provided'}
                  </Text>

                  <Text style={styles.detailLabel}>Email:</Text>
                  <Text style={styles.detailValue}>
                    {selectedCase.client?.email || selectedCase.contactMethod || 'Not specified'}
                  </Text>

                  <Text style={styles.detailLabel}>Phone:</Text>
                  <Text style={styles.detailValue}>
                    {selectedCase.client?.phoneNumber || 'Not specified'}
                  </Text>
                </View>
                
                {selectedCase.additionalNotes && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailTitle}>Additional Notes</Text>
                    <Text style={styles.detailValue}>{selectedCase.additionalNotes}</Text>
                  </View>
                )}
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailTitle}>Timeline</Text>
                  <Text style={styles.detailLabel}>Created:</Text>
                  <Text style={styles.detailValue}>{formatDate(selectedCase.createdAt || Date.now())}</Text>
                  
                  {selectedCase.appointmentDate && (
                    <>
                      <Text style={styles.detailLabel}>Scheduled:</Text>
                      <Text style={styles.detailValue}>
                        {formatDate(selectedCase.appointmentDate)} at {selectedCase.appointmentTime || 'Time not specified'}
                      </Text>
                    </>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Documents Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={documentModalVisible}
        onRequestClose={() => setDocumentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Case Documents</Text>
              <TouchableOpacity onPress={() => setDocumentModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedCase && selectedCase.documents && (
              <FlatList
                data={selectedCase.documents}
                renderItem={renderDocument}
                keyExtractor={(item, index) => index.toString()}
                style={styles.documentsList}
                ListEmptyComponent={
                  <View style={styles.noDocuments}>
                    <Ionicons name="document-outline" size={48} color={colors.textLight} />
                    <Text style={styles.noDocumentsText}>No documents uploaded</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: colors.white,
    fontSize: 14,
    opacity: 0.8,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  filterBar: {
    backgroundColor: colors.white,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterButton: {
    backgroundColor: colors.light,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterButtonText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  filterButtonTextSelected: {
    color: colors.white,
  },
  casesList: {
    flex: 1,
    padding: spacing.md,
  },
  caseCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  caseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  caseInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  caseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  caseClient: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 2,
  },
  caseType: {
    fontSize: 12,
    color: colors.textLight,
  },
  caseStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 12,
    marginBottom: spacing.xs,
  },
  statusText: {
    fontSize: 10,
    color: colors.white,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  urgencyText: {
    fontSize: 10,
    color: colors.textLight,
    textTransform: 'uppercase',
  },
  caseActions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 6,
  },
  statusButton: {
    borderWidth: 1,
    borderColor: colors.warning,
  },
  actionButtonText: {
    fontSize: 12,
    color: colors.primary,
    marginLeft: 4,
    fontWeight: '500',
  },
  caseDescription: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  descriptionText: {
    fontSize: 14,
    color: colors.textLight,
    lineHeight: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textLight,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  clearFilterButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    marginTop: spacing.lg,
  },
  clearFilterButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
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
    maxHeight: '85%',
    minHeight: '50%',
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
  detailSection: {
    marginBottom: spacing.xl,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: spacing.sm,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    color: colors.text,
    lineHeight: 22,
  },
  documentsList: {
    flex: 1,
    padding: spacing.lg,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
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
    fontWeight: '500',
    color: colors.text,
  },
  documentSize: {
    fontSize: 12,
    color: colors.textLight,
  },
  documentAction: {
    backgroundColor: colors.primary,
    padding: spacing.sm,
    borderRadius: 6,
  },
  noDocuments: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  noDocumentsText: {
    fontSize: 16,
    color: colors.textLight,
    marginTop: spacing.md,
  },
});
