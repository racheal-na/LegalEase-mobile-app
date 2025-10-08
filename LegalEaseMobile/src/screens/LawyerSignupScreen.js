import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';

export default function LawyerSignupScreen({ navigation }) {
  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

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
    
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!formData.middleName.trim()) {
      newErrors.middleName = 'Middle name is required';
    }
    
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const signupData = {
        firstName: formData.firstName,
        middleName: formData.middleName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
      };

      const response = await authService.lawyerSignup(signupData);
      
      if (response.data.status) {
        Alert.alert(
          'Success', 
          'Lawyer account created successfully! Please login to continue.',
          [{ text: 'OK', onPress: () => navigation.replace('LawyerLogin') }]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Signup failed. Please try again.');
      }
    } catch (error) {
      console.log('Signup error:', error.response?.data || error.message);
      const errorMessage = error.response?.data?.message || 'Signup failed. Please try again.';
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={GlobalStyles.safeContainer}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={GlobalStyles.scrollContainer}>
          <View style={styles.container}>
            <View style={styles.headerSection}>
              <Ionicons name="briefcase-outline" size={80} color={colors.primaryDark} />
              <Text style={styles.title}>Join as Lawyer</Text>
              <Text style={styles.subtitle}>Start your legal practice with LegalEase</Text>
            </View>

            <View style={styles.formSection}>
              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>First Name *</Text>
                <TextInput
                  style={[GlobalStyles.textInput, errors.firstName && styles.inputError]}
                  placeholder="Enter your first name"
                  value={formData.firstName}
                  onChangeText={(value) => handleInputChange('firstName', value)}
                  autoCapitalize="words"
                />
                {errors.firstName && <Text style={GlobalStyles.errorText}>{errors.firstName}</Text>}
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Middle Name *</Text>
                <TextInput
                  style={[GlobalStyles.textInput, errors.middleName && styles.inputError]}
                  placeholder="Enter your middle name"
                  value={formData.middleName}
                  onChangeText={(value) => handleInputChange('middleName', value)}
                  autoCapitalize="words"
                />
                {errors.middleName && <Text style={GlobalStyles.errorText}>{errors.middleName}</Text>}
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Last Name *</Text>
                <TextInput
                  style={[GlobalStyles.textInput, errors.lastName && styles.inputError]}
                  placeholder="Enter your last name"
                  value={formData.lastName}
                  onChangeText={(value) => handleInputChange('lastName', value)}
                  autoCapitalize="words"
                />
                {errors.lastName && <Text style={GlobalStyles.errorText}>{errors.lastName}</Text>}
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Email Address *</Text>
                <TextInput
                  style={[GlobalStyles.textInput, errors.email && styles.inputError]}
                  placeholder="Enter your professional email"
                  value={formData.email}
                  onChangeText={(value) => handleInputChange('email', value)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
                {errors.email && <Text style={GlobalStyles.errorText}>{errors.email}</Text>}
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Password *</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={[
                      GlobalStyles.textInput,
                      styles.passwordInput,
                      errors.password && styles.inputError
                    ]}
                    placeholder="Create a secure password"
                    value={formData.password}
                    onChangeText={(value) => handleInputChange('password', value)}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons 
                      name={showPassword ? 'eye-off' : 'eye'} 
                      size={20} 
                      color={colors.textLight} 
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && <Text style={GlobalStyles.errorText}>{errors.password}</Text>}
              </View>

              <View style={GlobalStyles.inputContainer}>
                <Text style={GlobalStyles.inputLabel}>Confirm Password *</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={[
                      GlobalStyles.textInput,
                      styles.passwordInput,
                      errors.confirmPassword && styles.inputError
                    ]}
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChangeText={(value) => handleInputChange('confirmPassword', value)}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <Ionicons 
                      name={showConfirmPassword ? 'eye-off' : 'eye'} 
                      size={20} 
                      color={colors.textLight} 
                    />
                  </TouchableOpacity>
                </View>
                {errors.confirmPassword && <Text style={GlobalStyles.errorText}>{errors.confirmPassword}</Text>}
              </View>

              <TouchableOpacity
                style={[styles.lawyerButton, loading && styles.disabledButton]}
                onPress={handleSignup}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.lawyerButtonText}>Create Lawyer Account</Text>
                )}
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={colors.accent} />
                <Text style={styles.infoText}>
                  After registration, you'll need to complete your professional profile 
                  including license information and experience details.
                </Text>
              </View>

              <View style={styles.linkSection}>
                <Text style={styles.linkText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('LawyerLogin')}>
                  <Text style={styles.linkButton}>Login here</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  headerSection: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.md,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textLight,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  formSection: {
    flex: 1,
    paddingBottom: spacing.xl,
  },
  passwordContainer: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 50,
  },
  eyeIcon: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.sm,
    padding: spacing.xs,
  },
  inputError: {
    borderColor: colors.danger,
    borderWidth: 1,
  },
  lawyerButton: {
    backgroundColor: colors.primaryDark,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  lawyerButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.light,
    padding: spacing.md,
    borderRadius: 8,
    marginVertical: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    marginLeft: spacing.sm,
    lineHeight: 20,
  },
  linkSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  linkText: {
    fontSize: 14,
    color: colors.textLight,
  },
  linkButton: {
    fontSize: 14,
    color: colors.primaryDark,
    fontWeight: '600',
  },
});
