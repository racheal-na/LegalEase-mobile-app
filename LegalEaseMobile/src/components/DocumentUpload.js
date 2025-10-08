import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { colors, spacing } from '../styles/GlobalStyles';

const DocumentUpload = ({ onDocumentsChange, maxFiles = 5, acceptedTypes = ['*/*'] }) => {
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const pickDocument = async () => {
    try {
      if (selectedDocuments.length >= maxFiles) {
        Alert.alert('Limit Reached', `You can only upload up to ${maxFiles} documents.`);
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: acceptedTypes,
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const document = result.assets[0];
        
        // Check file size (limit to 10MB)
        if (document.size > 10 * 1024 * 1024) {
          Alert.alert('File Too Large', 'Please select a file smaller than 10MB.');
          return;
        }

        const documentInfo = {
          id: Date.now().toString(),
          name: document.name,
          uri: document.uri,
          type: document.mimeType || 'application/octet-stream',
          size: document.size,
        };

        const newDocuments = [...selectedDocuments, documentInfo];
        setSelectedDocuments(newDocuments);
        onDocumentsChange(newDocuments);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to select document. Please try again.');
    }
  };

  const removeDocument = (documentId) => {
    const newDocuments = selectedDocuments.filter(doc => doc.id !== documentId);
    setSelectedDocuments(newDocuments);
    onDocumentsChange(newDocuments);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName) => {
    const extension = fileName.split('.').pop().toLowerCase();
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
      default:
        return 'document-attach';
    }
  };

  const renderDocument = ({ item }) => (
    <View style={styles.documentItem}>
      <View style={styles.documentInfo}>
        <Ionicons 
          name={getFileIcon(item.name)} 
          size={24} 
          color={colors.primary} 
        />
        <View style={styles.documentDetails}>
          <Text style={styles.documentName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.documentSize}>
            {formatFileSize(item.size)}
          </Text>
        </View>
      </View>
      <TouchableOpacity 
        style={styles.removeButton}
        onPress={() => removeDocument(item.id)}
      >
        <Ionicons name="close-circle" size={20} color={colors.error} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Attach Documents</Text>
      <Text style={styles.subtitle}>
        Upload relevant documents for your case (Max {maxFiles} files, up to 10MB each)
      </Text>

      <TouchableOpacity 
        style={styles.uploadButton} 
        onPress={pickDocument}
        disabled={uploading || selectedDocuments.length >= maxFiles}
      >
        {uploading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <>
            <Ionicons name="cloud-upload-outline" size={24} color={colors.primary} />
            <Text style={styles.uploadButtonText}>
              {selectedDocuments.length >= maxFiles 
                ? `Maximum ${maxFiles} files selected` 
                : 'Select Document'}
            </Text>
          </>
        )}
      </TouchableOpacity>

      {selectedDocuments.length > 0 && (
        <View style={styles.documentsContainer}>
          <Text style={styles.documentsTitle}>
            Selected Documents ({selectedDocuments.length}/{maxFiles})
          </Text>
          <FlatList
            data={selectedDocuments}
            renderItem={renderDocument}
            keyExtractor={(item) => item.id}
            style={styles.documentsList}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  uploadButtonText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
    marginLeft: spacing.sm,
  },
  documentsContainer: {
    marginTop: spacing.lg,
  },
  documentsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  documentsList: {
    maxHeight: 200,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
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
    marginTop: 2,
  },
  removeButton: {
    padding: spacing.xs,
  },
});

export default DocumentUpload;
