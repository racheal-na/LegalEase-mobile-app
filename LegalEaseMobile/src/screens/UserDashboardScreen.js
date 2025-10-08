import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  TextInput,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { lawyerProfileService, authService, tokenUtils, testConnection, imageUtils } from '../services/api';
import { GlobalStyles, colors, spacing } from '../styles/GlobalStyles';
import { useFocusEffect } from '@react-navigation/native';

export default function UserDashboardScreen({ navigation }) {
  const [lawyers, setLawyers] = useState([]);
  const [filteredLawyers, setFilteredLawyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedExperience, setSelectedExperience] = useState('');
  const [selectedPriceRange, setSelectedPriceRange] = useState('');

  const fetchLawyers = async () => {
    try {
      console.log('Fetching lawyers from API...');
      const response = await lawyerProfileService.getAllProfiles();
      
      console.log('API Response Status:', response.status);
      console.log('API Response Data:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
         console.log('Lawyers data received:', response.data.map(lawyer => ({
           name: lawyer.fullName,
           hasImage: !!lawyer.profileImage,
           imageValue: lawyer.profileImage
         })));
         setLawyers(response.data);
         setFilteredLawyers(response.data);
         console.log(`Successfully loaded ${response.data.length} lawyers`);
       } else {
         console.log('Invalid response format or empty data');
         setLawyers([]);
         setFilteredLawyers([]);
       }
    } catch (error) {
      console.error('Error fetching lawyers:', {
        message: error.message,
        code: error.code,
        response: error.response?.data,
        status: error.response?.status,
        stack: error.stack
      });
      
      let errorMessage = 'Failed to load lawyers. Please try again.';
      
      if (error.code === 'NETWORK_ERROR' || error.message.includes('Network Error')) {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Authentication error. Please login again.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error. Please try again later.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLawyers();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    console.log('Logout button pressed - handleLogout called');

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
          onPress: () => console.log('Logout cancelled')
        },
        {
          text: 'Logout',
          onPress: async () => {
            console.log('Logout confirmed - starting process...');
            await performLogout();
          }
        }
      ]
    );
    */
  };

  const performLogout = async () => {
    try {
      console.log('Starting logout API call...');
      const logoutResponse = await authService.clientLogout();
      console.log('Logout API response:', logoutResponse);

      console.log('Removing token...');
      await tokenUtils.removeToken();
      console.log('Token removed successfully');

      console.log('Resetting navigation...');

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

        console.log('Navigation reset to Welcome screen - logout complete');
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
      console.error('Logout error:', error);
      // Even if logout fails, remove token and navigate
      try {
        console.log('API failed, removing token anyway...');
        await tokenUtils.removeToken();
        console.log('Token removed despite API error');

        console.log('Resetting navigation after error...');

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
          console.log('Navigation reset after error');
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
        console.error('Token removal error:', tokenError);
        Alert.alert('Error', 'Failed to logout properly. Please restart the app.');
      }
    }
  };

  const handleSelectLawyer = (lawyerId) => {
    console.log('Navigating to LawyerDetails with ID:', lawyerId);
    try {
      navigation.navigate('LawyerDetails', { lawyerId });
      console.log('Navigation successful');
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Failed to open lawyer details');
    }
  };

  const filterLawyers = (query, locationFilter, experienceFilter, priceFilter) => {
    let filtered = lawyers;

    // Search by name or location
    if (query.trim()) {
      filtered = filtered.filter(lawyer => 
        lawyer.fullName.toLowerCase().includes(query.toLowerCase()) ||
        lawyer.currentWorkingLocation.toLowerCase().includes(query.toLowerCase())
      );
    }

    // Filter by location
    if (locationFilter) {
      filtered = filtered.filter(lawyer => 
        lawyer.currentWorkingLocation.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }

    // Filter by experience
    if (experienceFilter) {
      const minExp = parseInt(experienceFilter);
      filtered = filtered.filter(lawyer => 
        parseInt(lawyer.YearsOfExperience) >= minExp
      );
    }

    // Filter by price range
    if (priceFilter) {
      const [minPrice, maxPrice] = priceFilter.split('-').map(p => parseInt(p));
      filtered = filtered.filter(lawyer => {
        const price = parseInt(lawyer.minPriceInETB);
        return price >= minPrice && (maxPrice ? price <= maxPrice : true);
      });
    }

    setFilteredLawyers(filtered);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    filterLawyers(query, selectedLocation, selectedExperience, selectedPriceRange);
  };

  const handleFilterApply = () => {
    filterLawyers(searchQuery, selectedLocation, selectedExperience, selectedPriceRange);
    setFilterModalVisible(false);
  };

  const clearFilters = () => {
    setSelectedLocation('');
    setSelectedExperience('');
    setSelectedPriceRange('');
    setSearchQuery('');
    setFilteredLawyers(lawyers);
    setFilterModalVisible(false);
  };

  const getUniqueLocations = () => {
    const locations = lawyers.map(lawyer => lawyer.currentWorkingLocation);
    return [...new Set(locations)];
  };


  useFocusEffect(
    useCallback(() => {
      fetchLawyers();
    }, [])
  );

  const renderLawyerCard = (lawyer, index) => (
    <TouchableOpacity
      key={index}
      style={styles.lawyerCard}
      onPress={() => handleSelectLawyer(lawyer._id)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.profileImageContainer}>
          {imageUtils.isValidImageUrl(lawyer.profileImage) ? (
            <Image
              source={imageUtils.getImageSource(lawyer.profileImage)}
              style={styles.profileImage}
              onError={(error) => imageUtils.logImageError(lawyer.fullName, error)}
              onLoad={() => imageUtils.logImageSuccess(lawyer.fullName)}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="person" size={30} color={colors.textLight || '#7b8a9b'} />
            </View>
          )}
        </View>
        <View style={styles.lawyerInfo}>
          <Text style={styles.lawyerName}>{lawyer.fullName}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="briefcase-outline" size={14} color={colors.textLight} />
            <Text style={styles.infoText}>{lawyer.YearsOfExperience} years experience</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={14} color={colors.textLight} />
            <Text style={styles.infoText}>{lawyer.currentWorkingLocation}</Text>
          </View>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.priceText}>ETB {lawyer.minPriceInETB}</Text>
          <Text style={styles.priceLabel}>Consultation</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => handleSelectLawyer(lawyer._id)}
        >
          <Text style={styles.selectButtonText}>View Details</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={GlobalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading lawyers...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={GlobalStyles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="scale" size={24} color={colors.white} />
          <Text style={styles.headerTitle}>LegalEase</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            console.log('Logout button pressed directly');
            Alert.alert('Button Pressed', 'Logout button was pressed!');
            handleLogout();
          }}
          style={styles.logoutButton}
        >
          <Ionicons name="log-out-outline" size={24} color={colors.white} />
        </TouchableOpacity>
      </View>

      <FlatList
        style={styles.content}
        data={filteredLawyers}
        keyExtractor={(item) => item._id}
        renderItem={({ item: lawyer, index }) => renderLawyerCard(lawyer, index)}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListHeaderComponent={
          <>
            <View style={styles.welcomeSection}>
              <Text style={styles.welcomeText}>Find Your Legal Expert</Text>
              <Text style={styles.welcomeSubtext}>
                Browse through our network of qualified lawyers
              </Text>
              <TouchableOpacity
                style={styles.createCaseButton}
                onPress={() => navigation.navigate('CaseCreation')}
              >
                <Ionicons name="add-circle" size={20} color={colors.white} />
                <Text style={styles.createCaseButtonText}>Create New Case</Text>
              </TouchableOpacity>
            </View>

            {/* Search and Filter Section */}
            <View style={styles.searchSection}>
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={colors.textLight} style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search lawyers by name or location..."
                  value={searchQuery}
                  onChangeText={handleSearch}
                  placeholderTextColor={colors.textLight}
                />
              </View>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setFilterModalVisible(true)}
              >
                <Ionicons name="options" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.statsSection}>
              <View style={styles.statCard}>
                <Ionicons name="people" size={24} color={colors.primary} />
                <Text style={styles.statNumber}>{filteredLawyers.length}</Text>
                <Text style={styles.statLabel}>Available Lawyers</Text>
              </View>
              <View style={styles.statCard}>
                <Ionicons name="star" size={24} color={colors.warning} />
                <Text style={styles.statNumber}>4.8</Text>
                <Text style={styles.statLabel}>Average Rating</Text>
              </View>
            </View>

            <View style={styles.lawyersSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Available Lawyers</Text>
                <TouchableOpacity>
                  <Text style={styles.sectionAction}>View All</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="search" size={64} color={colors.textLight} />
            <Text style={styles.emptyStateTitle}>No Lawyers Found</Text>
            <Text style={styles.emptyStateText}>
              {searchQuery || selectedLocation || selectedExperience || selectedPriceRange
                ? 'No lawyers match your search criteria. Try adjusting your filters.'
                : 'There are currently no lawyers available in our network.'}
            </Text>
            {searchQuery || selectedLocation || selectedExperience || selectedPriceRange ? (
              <TouchableOpacity style={styles.retryButton} onPress={clearFilters}>
                <Text style={styles.retryButtonText}>Clear Filters</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.retryButton} onPress={fetchLawyers}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Filter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Lawyers</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Location Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterTitle}>Location</Text>
                <View style={styles.filterOptions}>
                  <TouchableOpacity 
                    style={[styles.filterOption, !selectedLocation && styles.filterOptionSelected]}
                    onPress={() => setSelectedLocation('')}
                  >
                    <Text style={[styles.filterOptionText, !selectedLocation && styles.filterOptionTextSelected]}>All Locations</Text>
                  </TouchableOpacity>
                  {getUniqueLocations().map((location, index) => (
                    <TouchableOpacity 
                      key={index}
                      style={[styles.filterOption, selectedLocation === location && styles.filterOptionSelected]}
                      onPress={() => setSelectedLocation(location)}
                    >
                      <Text style={[styles.filterOptionText, selectedLocation === location && styles.filterOptionTextSelected]}>{location}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Experience Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterTitle}>Minimum Experience</Text>
                <View style={styles.filterOptions}>
                  {['', '1', '3', '5', '10'].map((exp, index) => (
                    <TouchableOpacity 
                      key={index}
                      style={[styles.filterOption, selectedExperience === exp && styles.filterOptionSelected]}
                      onPress={() => setSelectedExperience(exp)}
                    >
                      <Text style={[styles.filterOptionText, selectedExperience === exp && styles.filterOptionTextSelected]}>
                        {exp ? `${exp}+ years` : 'Any Experience'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Price Range Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterTitle}>Price Range (ETB)</Text>
                <View style={styles.filterOptions}>
                  {['', '0-500', '500-1000', '1000-2000', '2000'].map((range, index) => (
                    <TouchableOpacity 
                      key={index}
                      style={[styles.filterOption, selectedPriceRange === range && styles.filterOptionSelected]}
                      onPress={() => setSelectedPriceRange(range)}
                    >
                      <Text style={[styles.filterOptionText, selectedPriceRange === range && styles.filterOptionTextSelected]}>
                        {range === '' ? 'Any Price' : 
                         range === '2000' ? '2000+ ETB' : 
                         `${range} ETB`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
                <Text style={styles.clearButtonText}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={handleFilterApply}>
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: spacing.sm,
  },
  logoutButton: {
    padding: spacing.xs,
    zIndex: 10,
    position: 'relative',
  },
  content: {
    flex: 1,
  },
  welcomeSection: {
    padding: spacing.lg,
    backgroundColor: colors.white,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  welcomeSubtext: {
    fontSize: 16,
    color: colors.textLight,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  createCaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  createCaseButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  statsSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
  },
  lawyersSection: {
    paddingHorizontal: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  sectionAction: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  lawyerCard: {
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  profileImageContainer: {
    marginRight: spacing.md,
  },
  profileImage: {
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs / 2,
  },
  infoText: {
    fontSize: 14,
    color: colors.textLight,
    marginLeft: spacing.xs / 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  priceLabel: {
    fontSize: 12,
    color: colors.textLight,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.light,
    borderRadius: 8,
  },
  selectButtonText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    marginRight: spacing.xs,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textLight,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    marginTop: spacing.lg,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
  // Search and Filter Styles
  searchSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 16,
    color: colors.text,
  },
  filterButton: {
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: 12,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  // Modal Styles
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
    padding: spacing.lg,
  },
  filterSection: {
    marginBottom: spacing.xl,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filterOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  filterOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterOptionText: {
    fontSize: 14,
    color: colors.text,
  },
  filterOptionTextSelected: {
    color: colors.white,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  clearButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
  },
  clearButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  applyButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
