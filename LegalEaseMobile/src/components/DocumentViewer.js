import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { colors, spacing } from '../styles/GlobalStyles';

const DocumentViewer = ({ documents = [], title = "Documents" }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [downloading, setDownloading] = useState({});

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName) => {
    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    switch (extension) {
      case 'pdf':
        return 'document-text';
      case 'doc':
      case 'docx':
        return 'document';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return 'image';
      case 'txt':
        return 'document-text-outline';
      case 'xlsx':
      case 'xls':
        return 'grid';
      default:
        return 'document-attach';
    }
  };

  const handleDownloadDocument = async (document) => {
    if (!document.uri) {
      Alert.alert('Error', 'Document URL not available');
      return;
    }

    setDownloading(prev => ({ ...prev, [document.id]: true }));

    try {
      // For local files, we can directly share them
      if (document.uri.startsWith('file://') || document.uri.includes('cache')) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(document.uri);
        } else {
          Alert.alert('Info', 'Sharing not available on this device');
        }
      } else {
        // For remote files, download first
        const fileUri = FileSystem.documentDirectory + document.name;
        const downloadResult = await FileSystem.downloadAsync(document.uri, fileUri);
        
        if (downloadResult.status === 200) {
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(downloadResult.uri);
          } else {
            Alert.alert('Success', `Document saved to ${downloadResult.uri}`);
          }
        } else {
          throw new Error('Failed to download file');
        }
      }
    } catch (error) {
      console.error('Error downloading document:', error);
      Alert.alert('Error', 'Failed to download document. Please try again.');
    } finally {
      setDownloading(prev => ({ ...prev, [document.id]: false }));
    }
  };

  const handleViewDocument = async (document) => {
    if (!document.uri) {
      Alert.alert('Error', 'Document URL not available');
      return;
    }

    try {
      const supported = await Linking.canOpenURL(document.uri);
      if (supported) {
        await Linking.openURL(document.uri);
      } else {
        // Fallback to download/share
        handleDownloadDocument(document);
      }
    } catch (error) {
      console.error('Error opening document:', error);
      // Fallback to download/share
      handleDownloadDocument(document);
    }
  };

  const renderDocument = (document, index) => (
    <View key={document.id || index} style={styles.documentItem}>
      <View style={styles.documentInfo}>
        <Ionicons 
          name={getFileIcon(document.name)} 
          size={32} 
          color={colors.primary} 
        />
        <View style={styles.documentDetails}>
          <Text style={styles.documentName} numberOfLines={2}>
            {document.name}
          </Text>
          {document.size && (
            <Text style={styles.documentSize}>
              {formatFileSize(document.size)}
            </Text>
          )}
          {document.type && (
            <Text style={styles.documentType}>
              {document.type}
            </Text>
          )}
        </View>
      </View>
      
      <View style={styles.documentActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleViewDocument(document)}
        >
          <Ionicons name="eye" size={16} color={colors.primary} />
          <Text style={styles.actionButtonText}>View</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleDownloadDocument(document)}
          disabled={downloading[document.id]}
        >
          {downloading[document.id] ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <>
              <Ionicons name="download" size={16} color={colors.primary} />
              <Text style={styles.actionButtonText}>Download</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  if (!documents || documents.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.emptyState}>
          <Ionicons name="document-outline" size={32} color={colors.textLight} />
          <Text style={styles.emptyStateText}>No documents available</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.documentCount}>
          {documents.length} document{documents.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Show first 2 documents inline */}
      <View style={styles.documentsPreview}>
        {documents.slice(0, 2).map((document, index) => (
          <View key={document.id || index}>
            {renderDocument(document, index)}
          </View>
        ))}
      </View>

      {/* Show "View All" button if more than 2 documents */}
      {documents.length > 2 && (
        <TouchableOpacity 
          style={styles.viewAllButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.viewAllButtonText}>
            View All Documents ({documents.length})
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      )}

      {/* Full documents modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {documents.map((document, index) => (
                <View key={document.id || index}>
                  {renderDocument(document, index)}
                </View>
              ))}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  documentCount: {
    fontSize: 12,
    color: colors.textLight,
  },
  documentsPreview: {
    gap: spacing.sm,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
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
    marginRight: spacing.md,
  },
  documentDetails: {
    marginLeft: spacing.md,
    flex: 1,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 2,
  },
  documentSize: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 2,
  },
  documentType: {
    fontSize: 10,
    color: colors.textLight,
    fontStyle: 'italic',
  },
  documentActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  actionButtonText: {
    fontSize: 12,
    color: colors.primary,
    marginLeft: spacing.xs / 2,
    fontWeight: '500',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light,
    padding: spacing.md,
    borderRadius: 8,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  viewAllButtonText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    marginRight: spacing.xs,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.light,
    borderRadius: 12,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: spacing.sm,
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
    gap: spacing.sm,
  },
});

export default DocumentViewer;
