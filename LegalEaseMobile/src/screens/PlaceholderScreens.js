import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import { authService, tokenUtils, caseService, imageUtils } from '../services/api';
import { useFocusEffect } from '@react-navigation/native';

// Lawyer Dashboard Screen
export function LawyerDashboardScreen({ navigation }) {
  const [cases, setCases] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, active: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      console.log('Fetching lawyer dashboard data...');
      
      // Fetch lawyer cases
      try {
        console.log('Making API call to get lawyer cases...');
        const casesResponse = await caseService.getLawyerCases();
        console.log('API Response received:', {
          status: casesResponse.status,
          data: casesResponse.data,
          hasData: !!casesResponse.data,
          dataType: typeof casesResponse.data
        });

        if (casesResponse && casesResponse.status === 200 && casesResponse.data) {
           // Handle different response structures
           let casesArray = [];
           if (casesResponse.data.cases && Array.isArray(casesResponse.data.cases)) {
             casesArray = casesResponse.data.cases;
           } else if (Array.isArray(casesResponse.data)) {
             casesArray = casesResponse.data;
           }

           // Ensure casesArray is always an array
           if (!Array.isArray(casesArray)) {
             casesArray = [];
           }

           setCases(casesArray);

           // Calculate stats
           const total = casesArray.length;
           const pending = casesArray.filter(c => c && c.status === 'Pending').length;
           const active = casesArray.filter(c => c && (c.status === 'Active' || c.status === 'In Progress')).length;
           const completed = casesArray.filter(c => c && (c.status === 'Completed' || c.status === 'Closed')).length;

           setStats({ total, pending, active, completed });
           console.log(`Loaded ${total} cases for lawyer`);
         } else {
           console.log('No cases data in response or invalid response structure');
           console.log('Response object:', casesResponse);
           setCases([]);
           setStats({ total: 0, pending: 0, active: 0, completed: 0 });
         }
      } catch (error) {
         console.error('Error fetching cases:', {
           message: error.message,
           status: error.response?.status,
           data: error.response?.data,
           stack: error.stack
         });

         // Handle different error scenarios
         if (error.response?.status === 401) {
           console.log('Authentication error - token may be invalid');
           Alert.alert('Authentication Error', 'Please log in again to view your cases.');
         } else if (error.response?.status === 404) {
           console.log('No cases found for this lawyer');
         } else if (error.response?.status === 500) {
           console.log('Server error occurred');
           Alert.alert('Server Error', 'Unable to load cases. Please try again later.');
         } else {
           console.log('Unknown error occurred');
           Alert.alert('Error', 'Failed to load cases. Please check your connection and try again.');
         }

         setCases([]);
         setStats({ total: 0, pending: 0, active: 0, completed: 0 });
       }
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    console.log('Lawyer logout button pressed - handleLogout called');

    // TEMPORARY: Skip alert and go directly to logout for testing
    console.log('=== SKIPPING ALERT - DIRECT LOGOUT TEST ===');
    await performLogout();

    // Uncomment below to use alert again
    /*
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => console.log('Lawyer logout cancelled')
        },
        {
          text: 'Logout',
          onPress: async () => {
            console.log('=== LAWYER LOGOUT CONFIRMED - STARTING PROCESS ===');
            console.log('Lawyer logout confirmed - starting process...');
            await performLogout();
          }
        }
      ]
    );
    */
  };

  const performLogout = async () => {
    try {
      console.log('Starting lawyer logout API call...');
      const logoutResponse = await authService.lawyerLogout();
      console.log('Lawyer logout API response:', logoutResponse);

      console.log('Removing lawyer token...');
      await tokenUtils.removeToken();
      console.log('Lawyer token removed successfully');

      console.log('Resetting lawyer navigation...');

      // Try multiple navigation approaches
      try {
        // First try: traverse up to find root navigator
        let navToUse = navigation;
        while (navToUse.getParent && navToUse.getParent()) {
          navToUse = navToUse.getParent();
        }
        console.log('Found root navigation:', navToUse);

        // Try reset first
        navToUse.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Welcome' }],
          })
        );

        console.log('Lawyer navigation reset to Welcome screen - logout complete');
      } catch (navError) {
        console.error('Navigation dispatch failed:', navError);

        // Fallback 1: try navigate with reset
        try {
          console.log('Trying navigate with reset...');
          navigation.reset({
            index: 0,
            routes: [{ name: 'Welcome' }],
          });
          console.log('Fallback 1 navigation successful');
        } catch (fallbackError1) {
          console.error('Fallback 1 navigation failed:', fallbackError1);

          // Fallback 2: try simple navigate
          try {
            console.log('Trying simple navigate...');
            navigation.navigate('Welcome');
            console.log('Fallback 2 navigation successful');
          } catch (fallbackError2) {
            console.error('Fallback 2 navigation failed:', fallbackError2);

            // Fallback 3: try pop to top then navigate
            try {
              console.log('Trying popToTop then navigate...');
              navigation.popToTop();
              setTimeout(() => {
                navigation.navigate('Welcome');
              }, 100);
              console.log('Fallback 3 navigation attempted');
            } catch (fallbackError3) {
              console.error('Fallback 3 navigation failed:', fallbackError3);
              Alert.alert('Navigation Error', 'Please restart the app manually.');
            }
          }
        }
      }
    } catch (error) {
      console.error('Lawyer logout error:', error);
      // Even if logout fails, remove token and navigate
      try {
        console.log('Lawyer API failed, removing token anyway...');
        await tokenUtils.removeToken();
        console.log('Lawyer token removed despite API error');

        console.log('Resetting lawyer navigation after error...');

        // Try multiple navigation approaches for error case
        try {
          let navToUseError = navigation;
          while (navToUseError.getParent && navToUseError.getParent()) {
            navToUseError = navToUseError.getParent();
          }
          console.log('Found root navigation for error case:', navToUseError);

          navToUseError.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'Welcome' }],
            })
          );
          console.log('Lawyer navigation reset after error');
        } catch (navError) {
          console.error('Error navigation dispatch failed:', navError);
          // Fallback 1: try navigate with reset
          try {
            console.log('Error: Trying navigate with reset...');
            navigation.reset({
              index: 0,
              routes: [{ name: 'Welcome' }],
            });
            console.log('Error fallback 1 navigation successful');
          } catch (fallbackError1) {
            console.error('Error fallback 1 navigation failed:', fallbackError1);
            // Fallback 2: try simple navigate
            try {
              console.log('Error: Trying simple navigate...');
              navigation.navigate('Welcome');
              console.log('Error fallback 2 navigation successful');
            } catch (fallbackError2) {
              console.error('Error fallback 2 navigation failed:', fallbackError2);
              // Fallback 3: try pop to top then navigate
              try {
                console.log('Error: Trying popToTop then navigate...');
                navigation.popToTop();
                setTimeout(() => {
                  navigation.navigate('Welcome');
                }, 100);
                console.log('Error fallback 3 navigation attempted');
              } catch (fallbackError3) {
                console.error('Error fallback 3 navigation failed:', fallbackError3);
                Alert.alert('Navigation Error', 'Please restart the app manually.');
              }
            }
          }
        }
      } catch (tokenError) {
        console.error('Lawyer token removal error:', tokenError);
        Alert.alert('Error', 'Failed to logout properly. Please restart the app.');
      }
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const renderStatCard = (title, count, icon, color) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statContent}>
        <View style={styles.statInfo}>
          <Text style={styles.statNumber}>{count}</Text>
          <Text style={styles.statLabel}>{title}</Text>
        </View>
        <Ionicons name={icon} size={24} color={color} />
      </View>
    </View>
  );

  const renderRecentCase = (caseItem, index) => {
    const getStatusColor = (status) => {
      switch (status?.toLowerCase()) {
        case 'pending': return colors.warning;
        case 'active': case 'in progress': return colors.primary;
        case 'completed': case 'closed': return colors.success;
        default: return colors.textLight;
      }
    };

    return (
      <TouchableOpacity key={index} style={styles.caseCard}>
        <View style={styles.caseHeader}>
          <Text style={styles.caseTitle} numberOfLines={1}>{caseItem.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(caseItem.status) }]}>
            <Text style={styles.statusText}>{caseItem.status}</Text>
          </View>
        </View>
        <Text style={styles.caseClient}>Client: {caseItem.clientName || 'Unknown'}</Text>
        <Text style={styles.caseType}>{caseItem.caseType}</Text>
        <Text style={styles.caseDate}>
          Created: {new Date(caseItem.createdAt || Date.now()).toLocaleDateString()}
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.dashboardContainer}>
        <View style={styles.dashboardHeader}>
          <Text style={styles.dashboardHeaderTitle}>Dashboard</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.dashboardContainer}>
      <View style={styles.dashboardHeader}>
        <View>
          <Text style={styles.dashboardHeaderTitle}>Dashboard</Text>
          <Text style={styles.dashboardHeaderSubtitle}>Your Legal Practice</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            console.log('Lawyer logout button pressed directly');
            Alert.alert('Button Pressed', 'Lawyer logout button was pressed!');
            handleLogout();
          }}
          style={styles.dashboardLogoutButton}
        >
          <Ionicons name="log-out-outline" size={24} color={colors.white} />
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        style={styles.dashboardContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Stats Section */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Case Overview</Text>
          <View style={styles.statsGrid}>
            {renderStatCard('Total Cases', stats.total, 'briefcase', colors.primary)}
            {renderStatCard('Pending', stats.pending, 'time', colors.warning)}
            {renderStatCard('Active', stats.active, 'play-circle', colors.success)}
            {renderStatCard('Completed', stats.completed, 'checkmark-circle', colors.info)}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('Cases')}
            >
              <Ionicons name="folder-open" size={32} color={colors.primary} />
              <Text style={styles.actionText}>View All Cases</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('Availability')}
            >
              <Ionicons name="calendar" size={32} color={colors.success} />
              <Text style={styles.actionText}>Set Availability</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('Profile')}
            >
              <Ionicons name="person" size={32} color={colors.info} />
              <Text style={styles.actionText}>Update Profile</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Cases */}
        <View style={styles.recentCasesSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Cases</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Cases')}>
              <Text style={styles.sectionAction}>View All</Text>
            </TouchableOpacity>
          </View>
          
          {cases.length > 0 ? (
            <FlatList
              data={cases.slice(0, 3)}
              keyExtractor={(item, index) => item._id || index.toString()}
              renderItem={({ item: caseItem, index }) => renderRecentCase(caseItem, index)}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
            />
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="briefcase-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyStateTitle}>No Cases Yet</Text>
              <Text style={styles.emptyStateText}>
                You don't have any cases assigned yet. Cases will appear here when clients book consultations with you.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Placeholder for LawyerProfileScreen
export function LawyerProfileScreen({ navigation }) {
  return (
    <SafeAreaView style={GlobalStyles.centerContainer}>
      <Ionicons name="person-circle" size={80} color={colors.primaryDark} />
      <Text style={styles.title}>Lawyer Profile</Text>
      <Text style={styles.subtitle}>Manage your professional profile</Text>
    </SafeAreaView>
  );
}

// Placeholder for CreateCaseScreen
export function CreateCaseScreen({ route, navigation }) {
  const { lawyerId } = route.params || {};
  
  return (
    <SafeAreaView style={GlobalStyles.centerContainer}>
      <Ionicons name="document-text" size={80} color={colors.primary} />
      <Text style={styles.title}>Create Case</Text>
      <Text style={styles.subtitle}>Submit your legal case</Text>
      {lawyerId && <Text style={styles.infoText}>For Lawyer ID: {lawyerId}</Text>}
    </SafeAreaView>
  );
}

// User Cases Screen - displays user's created cases
export function UserCasesScreen({ navigation }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchUserCases = async () => {
    try {
      console.log('Fetching user cases...');
      const response = await caseService.getUserCases();

      if (response.status === 200 && response.data) {
        // Handle different response structures
        let casesArray = [];
        if (response.data.cases && Array.isArray(response.data.cases)) {
          casesArray = response.data.cases;
        } else if (Array.isArray(response.data)) {
          casesArray = response.data;
        }

        setCases(casesArray);
        console.log(`Loaded ${casesArray.length} cases for user`);
      } else {
        setCases([]);
      }
    } catch (error) {
      console.error('Error fetching user cases:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });

      if (error.response?.status === 401) {
        Alert.alert('Error', 'Please log in to view your cases.');
      } else {
        Alert.alert('Error', 'Failed to load your cases. Please try again.');
      }
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUserCases();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchUserCases();
    }, [])
  );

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

  const renderCaseCard = ({ item: caseItem }) => (
    <View style={styles.caseCard}>
      <View style={styles.caseHeader}>
        <Text style={styles.caseTitle} numberOfLines={2}>
          {caseItem.caseTitle || caseItem.title}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(caseItem.status) }]}>
          <Text style={styles.statusText}>{caseItem.status || 'Pending'}</Text>
        </View>
      </View>

      <View style={styles.caseInfo}>
        <Text style={styles.caseType}>
          {caseItem.caseType} • {formatDate(caseItem.createdAt || Date.now())}
        </Text>
        <Text style={styles.caseDescription} numberOfLines={2}>
          {caseItem.caseDiscription || caseItem.description}
        </Text>
      </View>

      <View style={styles.caseFooter}>
        <View style={styles.lawyerInfo}>
          <Ionicons name="person-circle" size={20} color={colors.primary} />
          <Text style={styles.lawyerName}>
            {caseItem.lawyer?.fullName || caseItem.lawyerName || 'Assigned Lawyer'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.viewButton}
          onPress={() => navigation.navigate('CaseDetails', { caseId: caseItem._id })}
        >
          <Text style={styles.viewButtonText}>View Details</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Cases</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading your cases...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Cases</Text>
        <Text style={styles.headerSubtitle}>{cases.length} cases</Text>
      </View>

      {cases.length > 0 ? (
        <FlatList
          data={cases}
          keyExtractor={(item) => item._id}
          renderItem={renderCaseCard}
          style={styles.casesList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        />
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="briefcase-outline" size={64} color={colors.textLight} />
          <Text style={styles.emptyStateTitle}>No Cases Yet</Text>
          <Text style={styles.emptyStateText}>
            You haven't created any cases yet. Cases you create will appear here.
          </Text>
          <TouchableOpacity
            style={styles.createCaseButton}
            onPress={() => navigation.navigate('UserTabs', {
              screen: 'Dashboard'
            })}
          >
            <Text style={styles.createCaseButtonText}>Browse Lawyers</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// Placeholder for LawyerCasesScreen
export function LawyerCasesScreen({ navigation }) {
  return (
    <SafeAreaView style={GlobalStyles.centerContainer}>
      <Ionicons name="briefcase" size={80} color={colors.primaryDark} />
      <Text style={styles.title}>My Cases</Text>
      <Text style={styles.subtitle}>Manage client cases</Text>
    </SafeAreaView>
  );
}

// Placeholder for CreateAvailabilityScreen
export function CreateAvailabilityScreen({ navigation }) {
  return (
    <SafeAreaView style={GlobalStyles.centerContainer}>
      <Ionicons name="calendar" size={80} color={colors.primaryDark} />
      <Text style={styles.title}>Set Availability</Text>
      <Text style={styles.subtitle}>Manage your schedule</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.textLight,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  infoText: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  // Dashboard Styles
  dashboardContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  dashboardHeader: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  dashboardHeaderTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: 'bold',
  },
  dashboardHeaderSubtitle: {
    color: colors.white,
    fontSize: 14,
    opacity: 0.8,
  },
  dashboardLogoutButton: {
    padding: spacing.xs,
    zIndex: 10,
    position: 'relative',
  },
  dashboardContent: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  statsSection: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    borderLeftWidth: 4,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  statContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statInfo: {
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  quickActionsSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  actionText: {
    fontSize: 12,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
    fontWeight: '500',
  },
  recentCasesSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionAction: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  casesList: {
    gap: spacing.sm,
  },
  caseCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  caseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  caseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    color: colors.white,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  caseClient: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 2,
  },
  caseType: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
    marginBottom: 2,
  },
  caseDate: {
    fontSize: 12,
    color: colors.textLight,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.white,
    borderRadius: 12,
  },
  emptyStateTitle: {
    fontSize: 16,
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
  // User Cases Screen Styles
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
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
    marginTop: spacing.xs,
  },
  casesList: {
    flex: 1,
    padding: spacing.md,
  },
  caseCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  caseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  caseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    color: colors.white,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  caseInfo: {
    marginBottom: spacing.sm,
  },
  caseType: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  caseDescription: {
    fontSize: 14,
    color: colors.textLight,
    lineHeight: 20,
  },
  caseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  lawyerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  lawyerName: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    marginLeft: spacing.xs,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 6,
  },
  viewButtonText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
    marginRight: spacing.xs,
  },
  createCaseButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    marginTop: spacing.lg,
  },
  createCaseButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
});
