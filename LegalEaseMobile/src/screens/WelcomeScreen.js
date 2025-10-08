import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerSection}>
        <View style={styles.logoContainer}>
          <Ionicons name="scale" size={80} color={colors.primary} />
          <Text style={styles.logoText}>LegalEase</Text>
          <Text style={styles.tagline}>Your Legal Partner</Text>
        </View>
      </View>

      <View style={styles.contentSection}>
        <Text style={styles.welcomeText}>Welcome to LegalEase</Text>
        <Text style={styles.descriptionText}>
          Connect with qualified lawyers and get the legal assistance you need
        </Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.userTypeButton, styles.clientButton]}
            onPress={() => navigation.navigate('UserLogin')}
          >
            <View style={styles.buttonContent}>
              <Ionicons name="person" size={30} color={colors.white} />
              <View style={styles.buttonTextContainer}>
                <Text style={styles.buttonTitle}>I'm a Client</Text>
                <Text style={styles.buttonSubtitle}>Looking for legal help</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.white} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.userTypeButton, styles.lawyerButton]}
            onPress={() => navigation.navigate('LawyerLogin')}
          >
            <View style={styles.buttonContent}>
              <Ionicons name="briefcase" size={30} color={colors.white} />
              <View style={styles.buttonTextContainer}>
                <Text style={styles.buttonTitle}>I'm a Lawyer</Text>
                <Text style={styles.buttonSubtitle}>Ready to help clients</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.white} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footerSection}>
        <Text style={styles.footerText}>
          Professional legal services at your fingertips
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  headerSection: {
    flex: 0.4,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.secondary,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.primary,
    marginTop: spacing.md,
  },
  tagline: {
    fontSize: 18,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
  contentSection: {
    flex: 0.5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  descriptionText: {
    fontSize: 16,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  buttonContainer: {
    gap: spacing.md,
  },
  userTypeButton: {
    borderRadius: 12,
    padding: spacing.lg,
    shadowColor: colors.dark,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 8,
  },
  clientButton: {
    backgroundColor: colors.primary,
  },
  lawyerButton: {
    backgroundColor: colors.primaryDark,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonTextContainer: {
    flex: 1,
    marginLeft: spacing.md,
  },
  buttonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.white,
  },
  buttonSubtitle: {
    fontSize: 14,
    color: colors.white,
    opacity: 0.9,
    marginTop: spacing.xs / 2,
  },
  footerSection: {
    flex: 0.1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  footerText: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
  },
});
