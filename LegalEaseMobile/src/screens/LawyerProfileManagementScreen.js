import React, { useState, useEffect, useCallback } from 'react';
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
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { lawyerProfileService } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import { useFocusEffect } from '@react-navigation/native';

export default function LawyerProfileManagementScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileImage, setProfileImage] = useState(null);
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    licenseNumber: '',
    YearsOfExperience: '',
    currentWorkingLocation: '',
    minPriceInETB: '',
    maxPriceInETB: '',
    specializations: '',
    education: '',
    bio: '',
  });

  const fetchProfile = async () => {
    try {
      console.log('Fetching lawyer profile...');
      const response = await lawyerProfileService.getProfileById();
      
      if (response.status === 200 && response.data) {
        const profileData = response.data;
        setProfile(profileData);
        setFormData({
          fullName: profileData.fullName || '',
          phoneNumber: profileData.phoneNumber || '',
          licenseNumber: profileData.licenseNumber || '',
          YearsOfExperience: profileData.YearsOfExperience?.toString() || '',
          currentWorkingLocation: profileData.currentWorkingLocation || '',
          minPriceInETB: profileData.minPriceInETB?.toString() || '',
          maxPriceInETB: profileData.maxPriceInETB?.toString() || '',
          specializations: profileData.specializations || '',
          education: profileData.education || '',
          bio: profileData.bio || '',
        });

        if (profileData.profileImage && profileData.profileImage !== "uploaded") {
          setProfileImage({ uri: profileData.profileImage });
        } else if (profileData.profileImage === "uploaded") {
          // Profile image was uploaded but we don't have the URL yet
          // For now, we'll show a placeholder
          setProfileImage(null);
        }

        console.log('Profile loaded successfully');
      } else {
        // No profile exists yet - response.data is null
        setProfile(null);
        console.log('No profile found - will create new');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      if (error.response?.status === 401) {
        Alert.alert('Error', 'Please login again to manage your profile.');
      } else {
        // Profile doesn't exist yet - that's okay
        console.log('Profile not found - will create new profile');
      }
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [])
  );

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^[\d\s\-\+\(\)]{10,}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Please enter a valid phone number';
    }
    
    if (!formData.licenseNumber.trim()) {
      newErrors.licenseNumber = 'License number is required';
    }
    
    if (!formData.YearsOfExperience.trim()) {
      newErrors.YearsOfExperience = 'Years of experience is required';
    } else if (isNaN(formData.YearsOfExperience) || parseInt(formData.YearsOfExperience) < 0) {
      newErrors.YearsOfExperience = 'Please enter a valid number';
    }
    
    if (!formData.currentWorkingLocation.trim()) {
      newErrors.currentWorkingLocation = 'Working location is required';
    }
    
    if (!formData.minPriceInETB.trim()) {
      newErrors.minPriceInETB = 'Minimum price is required';
    } else if (isNaN(formData.minPriceInETB) || parseInt(formData.minPriceInETB) < 0) {
      newErrors.minPriceInETB = 'Please enter a valid price';
    }
    
    if (formData.maxPriceInETB.trim() && (isNaN(formData.maxPriceInETB) || parseInt(formData.maxPriceInETB) < 0)) {
      newErrors.maxPriceInETB = 'Please enter a valid price';
    }
    
    if (formData.maxPriceInETB && parseInt(formData.maxPriceInETB) <= parseInt(formData.minPriceInETB)) {
      newErrors.maxPriceInETB = 'Maximum price must be greater than minimum price';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const pickImage = async () => {
    try {
      console.log('🎨 pickImage function called!');
      console.log('Opening image picker...');

      console.log('📱 Requesting media library permissions...');
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      console.log('📱 Media library permission status:', status);

      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'We need camera roll permissions to select your profile picture. Please go to Settings and enable photo library access.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => Linking.openSettings() }
          ]
        );
        return;
      }

      console.log('🖼️ Launching image library picker...');
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaType ? [ImagePicker.MediaType.Images] : ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8, // Increased quality for better image
        exif: false, // Remove EXIF data for privacy
      });
      console.log('🖼️ Image picker result received:', result);

      console.log('Image picker result:', result);
      console.log('Result type:', result.type);
      console.log('Result canceled:', result.canceled);
      console.log('Result assets:', result.assets);

      // Handle different result structures for different versions
      if (result.type === 'success' || (!result.canceled && result.assets && result.assets.length > 0)) {
        let asset;

        // Handle different result structures
        if (result.assets && result.assets.length > 0) {
          asset = result.assets[0];
        } else if (result.uri) {
          // Fallback for older versions
          asset = {
            uri: result.uri,
            fileName: result.fileName || 'profile.jpg',
            fileSize: result.fileSize,
            width: result.width,
            height: result.height,
            type: result.type || 'image/jpeg',
          };
        } else {
          console.log('No image data found in result');
          Alert.alert('Error', 'No image was selected. Please try again.');
          return;
        }

        // Check file size (limit to 5MB)
        if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
          Alert.alert(
            'File Too Large',
            'Please select an image smaller than 5MB. Current size: ' + (asset.fileSize / (1024 * 1024)).toFixed(1) + 'MB',
            [{ text: 'OK' }]
          );
          return;
        }

        // Validate image dimensions
        if (asset.width && asset.height) {
          const minDimension = Math.min(asset.width, asset.height);
          if (minDimension < 200) {
            Alert.alert(
              'Image Too Small',
              'Please select a higher resolution image (minimum 200x200 pixels) for better quality.',
              [{ text: 'OK' }]
            );
            return;
          }
        }

        console.log('✅ Image selected:', {
          name: asset.fileName || 'profile.jpg',
          size: asset.fileSize ? (asset.fileSize / 1024).toFixed(1) + 'KB' : 'Unknown',
          dimensions: `${asset.width || '?'}x${asset.height || '?'}`,
          type: asset.type
        });

        setProfileImage({
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || 'profile.jpg',
          width: asset.width,
          height: asset.height,
        });

        Alert.alert(
          'Image Selected',
          'Your profile picture has been selected successfully!',
          [{ text: 'OK' }]
        );
      } else if (result.canceled) {
        console.log('Image selection cancelled by user');
      } else {
        console.log('Image selection failed or no image selected');
        Alert.alert('Error', 'No image was selected. Please try again.');
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(
        'Selection Failed',
        'Failed to select image. Please try again or choose a different image.',
        [{ text: 'OK' }]
      );
    }
  };

  const takePhoto = async () => {
    try {
      console.log('📷 takePhoto function called!');

      console.log('📷 Requesting camera permissions...');
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      console.log('📷 Camera permission status:', status);

      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'We need camera permissions to take your profile picture. Please go to Settings and enable camera access.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => Linking.openSettings() }
          ]
        );
        return;
      }

      console.log('📷 Launching camera...');
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaType ? [ImagePicker.MediaType.Images] : ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9, // Higher quality for camera photos
        exif: false, // Remove EXIF data for privacy
      });
      console.log('📷 Camera result received:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];

        // Check file size (limit to 5MB)
        if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
          Alert.alert(
            'File Too Large',
            'Photo is too large. Please try again with a smaller image. Current size: ' + (asset.fileSize / (1024 * 1024)).toFixed(1) + 'MB',
            [{ text: 'OK' }]
          );
          return;
        }

        console.log('📷 Photo captured:', {
          name: asset.fileName || 'profile.jpg',
          size: asset.fileSize ? (asset.fileSize / 1024).toFixed(1) + 'KB' : 'Unknown',
          dimensions: `${asset.width || '?'}x${asset.height || '?'}`
        });

        setProfileImage({
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || 'profile.jpg',
          width: asset.width,
          height: asset.height,
        });

        Alert.alert(
          'Photo Captured',
          'Your profile picture has been taken successfully!',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert(
        'Camera Failed',
        'Failed to take photo. Please try again or use the gallery option.',
        [{ text: 'OK' }]
      );
    }
  };

  const showImagePicker = () => {
    console.log('🎯 showImagePicker called!');
    console.log('📸 Current profileImage:', profileImage);

    const options = [
      { text: '📷 Take Photo', onPress: () => { console.log('📷 Take Photo button pressed!'); takePhoto(); } },
      { text: '🖼️ Choose from Gallery', onPress: () => { console.log('🖼️ Choose from Gallery button pressed!'); pickImage(); } },
    ];

    // Add remove option if there's an existing image
    if (profileImage) {
      options.unshift({ text: '🗑️ Remove Current Photo', onPress: removeImage, style: 'destructive' });
    }

    options.push({ text: 'Cancel', style: 'cancel' });

    console.log('📋 Alert options:', options.map(opt => opt.text));

    console.log('🚨 About to show selection dialog...');
    console.log('📱 Platform:', Platform.OS);

    // First, test if basic Alert works
    Alert.alert('Test', 'Basic Alert working?', [{ text: 'OK', onPress: () => console.log('✅ Basic Alert works!') }]);

    // Handle different platforms appropriately
    if (Platform.OS === 'web') {
      console.log('🌐 Using web-specific image picker');

      // For web, use HTML file input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = false;

      input.onchange = (event) => {
        const file = event.target.files[0];
        if (file) {
          console.log('🌐 Web file selected:', file.name);
          console.log('🌐 File type:', file.type);
          console.log('🌐 File size:', file.size);

          // Ensure the file has a proper image type
          const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
          if (!allowedTypes.includes(file.type)) {
            Alert.alert(
              'Invalid File Type',
              'Please select a valid image file (JPEG, PNG, or GIF).',
              [{ text: 'OK' }]
            );
            return;
          }

          // Create a new File object with explicit type to ensure multer recognizes it
          const properFile = new File([file], file.name, {
            type: file.type,
            lastModified: file.lastModified,
          });

          // Convert to the format expected by the rest of the code
          const webAsset = {
            uri: URL.createObjectURL(file),
            name: file.name,
            type: file.type,
            size: file.size,
            file: properFile, // Use the properly typed File object
          };

          console.log('🌐 Converted web asset:', webAsset);
          console.log('🌐 File object type:', webAsset.file.type);
          console.log('🌐 File object name:', webAsset.file.name);

          setProfileImage(webAsset);

          Alert.alert(
            'Image Selected',
            `File "${file.name}" (${(file.size / 1024).toFixed(1)} KB) selected successfully!`,
            [{ text: 'OK' }]
          );
        }
      };

      // Show browser's native file picker
      input.click();
      console.log('🌐 Web file picker opened');

    } else if (Platform.OS === 'ios') {
      const ActionSheetIOS = require('react-native').ActionSheetIOS;
      console.log('🍎 Using ActionSheetIOS for iOS');

      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Choose Option',
          message: 'What would you like to do?',
          options: ['📷 Take Photo', '🖼️ Choose from Gallery', 'Cancel'],
          cancelButtonIndex: 2,
        },
        (buttonIndex) => {
          console.log('🍎 ActionSheet button pressed:', buttonIndex);
          switch (buttonIndex) {
            case 0:
              console.log('📷 Take Photo selected via ActionSheet');
              takePhoto();
              break;
            case 1:
              console.log('🖼️ Choose from Gallery selected via ActionSheet');
              pickImage();
              break;
            case 2:
              console.log('❌ ActionSheet cancelled');
              break;
          }
        }
      );
    } else {
      // For Android and other platforms, try Alert.alert with simpler format
      console.log('🤖 Using Alert.alert for Android/other platforms');

      try {
        Alert.alert(
          'Choose Option',
          'What would you like to do?',
          [
            {
              text: '📷 Take Photo',
              onPress: () => {
                console.log('📷 Take Photo selected via Alert');
                takePhoto();
              },
            },
            {
              text: '🖼️ Choose from Gallery',
              onPress: () => {
                console.log('🖼️ Choose from Gallery selected via Alert');
                pickImage();
              },
            },
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => console.log('❌ Alert cancelled'),
            },
          ]
        );
        console.log('✅ Alert.alert executed successfully');
      } catch (alertError) {
        console.error('❌ Alert.alert failed:', alertError);
        // Ultimate fallback - show error message
        Alert.alert(
          'Error',
          'Unable to show selection options. Please try again.',
          [{ text: 'OK' }]
        );
      }
    }
  };

  const removeImage = () => {
    Alert.alert(
      'Remove Profile Picture',
      'Are you sure you want to remove your current profile picture?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setProfileImage(null);
            console.log('Profile image removed');
          }
        }
      ]
    );
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    
    try {
      const profileData = {
        ...formData,
        YearsOfExperience: parseInt(formData.YearsOfExperience),
        minPriceInETB: parseInt(formData.minPriceInETB),
        maxPriceInETB: formData.maxPriceInETB ? parseInt(formData.maxPriceInETB) : null,
      };

      // Handle profile image upload
      if (profileImage && profileImage.uri && !profileImage.uri.startsWith('http')) {
        try {
          console.log('Uploading profile image...');
          const imageResponse = await lawyerProfileService.uploadProfileImage(profileImage);

          if (imageResponse.data && imageResponse.data.imageUrl) {
            profileData.profileImage = imageResponse.data.imageUrl;
            console.log('✅ Profile image uploaded successfully:', imageResponse.data.imageUrl);
          } else {
            console.log('⚠️ Image upload response missing imageUrl');
          }
        } catch (imageError) {
          console.error('❌ Profile image upload failed:', imageError);
          // Continue with profile save even if image upload fails
          console.log('Continuing with profile save without image...');
        }
      }

      console.log('Saving profile data:', { ...profileData, profileImage: profileImage ? 'included' : 'none' });

      let response;
      if (profile) {
        // Update existing profile
        response = await lawyerProfileService.updateProfile(profileData);
      } else {
        // Create new profile
        response = await lawyerProfileService.createProfile(profileData);
      }

      if (response.status === 200 || response.status === 201) {
        // Determine if this is a new profile BEFORE updating state
        const originalProfileExists = !!profile;
        const isNewProfile = !originalProfileExists;

        // Update local profile state with the response data
        if (response.data && response.data.profile) {
          setProfile(response.data.profile);
        }

        const successTitle = isNewProfile ? '✅ Profile Created!' : '✅ Profile Updated!';
        const successMessage = isNewProfile
          ? 'Your lawyer profile has been created successfully! You can now set your availability for client bookings.'
          : 'Profile updated successfully!';

        console.log('✅ Profile save successful:', {
          isNewProfile,
          originalProfileExists,
          canNavigateToAvailability: true // Always allow navigation to availability after profile creation
        });

        // Check if we can navigate to availability screen
        const canNavigate = navigation && typeof navigation.navigate === 'function';
        console.log('Navigation available:', canNavigate);

        if (isNewProfile) {
          Alert.alert(
            successTitle,
            successMessage,
            [
              { text: 'Later', onPress: () => navigation.goBack() },
              {
                text: 'Set Availability',
                onPress: () => {
                  // Navigate to the Availability tab within the LawyerTabs navigator
                  navigation.navigate('Availability');
                }
              }
            ]
          );
        } else {
          Alert.alert(
            successTitle,
            successMessage,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        }
      } else {
        throw new Error('Failed to save profile');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      let errorMessage = 'Failed to save profile. Please try again.';
      
      if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || 'Invalid profile data. Please check your inputs.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Please login again to save your profile.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={GlobalStyles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {profile ? 'Update Profile' : 'Create Profile'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Profile Picture Section */}
          <View style={styles.profileImageSection}>
            <TouchableOpacity
              style={styles.profileImageContainer}
              onPress={() => {
                console.log('👆 Profile image tapped!');
                showImagePicker();
              }}
            >
              {profileImage ? (
                <Image source={{ uri: profileImage.uri }} style={styles.profileImage} />
              ) : (
                <View style={styles.placeholderImage}>
                  <Ionicons name="person" size={50} color={colors.textLight} />
                </View>
              )}
              <View style={styles.imageEditOverlay}>
                <Ionicons name={profileImage ? "create" : "camera"} size={20} color={colors.white} />
              </View>
            </TouchableOpacity>

            <Text style={styles.imageHint}>
              {profileImage ? 'Tap to change or remove profile picture' : 'Tap to add profile picture'}
            </Text>

            {profileImage && (
              <View style={styles.imageInfo}>
                <Text style={styles.imageInfoText}>
                  📏 {profileImage.width || '?'} × {profileImage.height || '?'} pixels
                </Text>
                <Text style={styles.imageInfoText}>
                  📁 {profileImage.name || 'profile.jpg'}
                </Text>
              </View>
            )}
          </View>

          {/* Basic Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                style={[styles.textInput, errors.fullName && styles.inputError]}
                placeholder="Enter your full name"
                value={formData.fullName}
                onChangeText={(value) => handleInputChange('fullName', value)}
                autoCapitalize="words"
              />
              {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={[styles.textInput, errors.phoneNumber && styles.inputError]}
                placeholder="Enter your phone number"
                value={formData.phoneNumber}
                onChangeText={(value) => handleInputChange('phoneNumber', value)}
                keyboardType="phone-pad"
              />
              {errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>License Number *</Text>
              <TextInput
                style={[styles.textInput, errors.licenseNumber && styles.inputError]}
                placeholder="Enter your license number"
                value={formData.licenseNumber}
                onChangeText={(value) => handleInputChange('licenseNumber', value)}
              />
              {errors.licenseNumber && <Text style={styles.errorText}>{errors.licenseNumber}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Years of Experience *</Text>
              <TextInput
                style={[styles.textInput, errors.YearsOfExperience && styles.inputError]}
                placeholder="Enter years of experience"
                value={formData.YearsOfExperience}
                onChangeText={(value) => handleInputChange('YearsOfExperience', value)}
                keyboardType="numeric"
              />
              {errors.YearsOfExperience && <Text style={styles.errorText}>{errors.YearsOfExperience}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Working Location *</Text>
              <TextInput
                style={[styles.textInput, errors.currentWorkingLocation && styles.inputError]}
                placeholder="Enter your working location"
                value={formData.currentWorkingLocation}
                onChangeText={(value) => handleInputChange('currentWorkingLocation', value)}
                autoCapitalize="words"
              />
              {errors.currentWorkingLocation && <Text style={styles.errorText}>{errors.currentWorkingLocation}</Text>}
            </View>
          </View>

          {/* Pricing Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pricing Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Minimum Price (ETB) *</Text>
              <TextInput
                style={[styles.textInput, errors.minPriceInETB && styles.inputError]}
                placeholder="Enter minimum consultation price"
                value={formData.minPriceInETB}
                onChangeText={(value) => handleInputChange('minPriceInETB', value)}
                keyboardType="numeric"
              />
              {errors.minPriceInETB && <Text style={styles.errorText}>{errors.minPriceInETB}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Maximum Price (ETB)</Text>
              <TextInput
                style={[styles.textInput, errors.maxPriceInETB && styles.inputError]}
                placeholder="Enter maximum consultation price (optional)"
                value={formData.maxPriceInETB}
                onChangeText={(value) => handleInputChange('maxPriceInETB', value)}
                keyboardType="numeric"
              />
              {errors.maxPriceInETB && <Text style={styles.errorText}>{errors.maxPriceInETB}</Text>}
            </View>
          </View>

          {/* Professional Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Professional Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Specializations</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Enter your specializations (e.g., Criminal Law, Corporate Law, etc.)"
                value={formData.specializations}
                onChangeText={(value) => handleInputChange('specializations', value)}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Education</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Enter your educational background"
                value={formData.education}
                onChangeText={(value) => handleInputChange('education', value)}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Professional Bio</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Write a brief professional biography"
                value={formData.bio}
                onChangeText={(value) => handleInputChange('bio', value)}
                multiline
                numberOfLines={4}
                maxLength={500}
              />
              <Text style={styles.characterCount}>{formData.bio.length}/500</Text>
            </View>
          </View>
        </ScrollView>

        {/* Save Button */}
        <View style={styles.saveContainer}>
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color={colors.white} />
                <Text style={styles.saveButtonText}>
                  {profile ? 'Update Profile' : 'Create Profile'}
                </Text>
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
  headerSpacer: {
    width: 24,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  profileImageSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: spacing.sm,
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
  imageEditOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  imageHint: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
  },
  imageInfo: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.light,
    borderRadius: 8,
    alignItems: 'center',
  },
  imageInfoText: {
    fontSize: 12,
    color: colors.text,
    marginVertical: 2,
    fontWeight: '500',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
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
    height: 80,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.error,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: spacing.xs,
  },
  characterCount: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'right',
    marginTop: spacing.xs,
  },
  saveContainer: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
  },
  saveButtonDisabled: {
    backgroundColor: colors.textLight,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
});
