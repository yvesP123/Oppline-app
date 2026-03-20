import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  TextInput,
  FlatList,
  Alert,
  RefreshControl,
  Linking
} from 'react-native';

const { width, height } = Dimensions.get('window');
import { supabase } from '../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Saved = ({ navigation }) => {
  const [savedJobs, setSavedJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchFocused, setSearchFocused] = useState(false);

  const filters = ['All', 'Active', 'Expired', 'Recent'];

  useEffect(() => {
    fetchSavedJobs();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [savedJobs, searchQuery, activeFilter]);

 const fetchSavedJobs = async () => {
  setIsLoading(true);
  try {
    // Try multiple sources for user ID to handle different storage methods
    let userId = null;
    
    // First, try to get the UUID that might be stored separately
    const storedUserId = await AsyncStorage.getItem("userID");
    if (storedUserId) {
      userId = storedUserId;
      console.log('Using stored UUID:', userId);
    } else {
      // Fallback to Google user ID
      const userInfoString = await AsyncStorage.getItem("userInfo");
      if (userInfoString) {
        const userInfo = JSON.parse(userInfoString);
        userId = userInfo.id; // Google user ID
        console.log('Using Google user ID:', userId);
      }
    }
    
    if (!userId) {
      Alert.alert('Error', 'User not found. Please sign in again.');
      navigation.navigate('Login');
      return;
    }

    console.log('Fetching jobs for user ID:', userId);

    // Query using the user ID - ADD THE FILTER HERE
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', userId)  // 🔥 This is the key line that was missing!
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching saved jobs:', error);
      
      // If the query fails, try different user ID formats or email lookup
      console.log('Trying alternative user identification...');
      
      // Try with string conversion in case of type mismatch
      const { data: altData, error: altError } = await supabase
        .from('jobs')
        .select('*')
        .eq('user_id', userId.toString())
        .order('created_at', { ascending: false });
        
      if (!altError && altData) {
        console.log('Fetched jobs with string conversion:', altData);
        setSavedJobs(altData || []);
        return;
      }
      
      // If still failing and we used stored UUID, try with Google ID
      if (storedUserId) {
        const userInfoString = await AsyncStorage.getItem("userInfo");
        if (userInfoString) {
          const userInfo = JSON.parse(userInfoString);
          const { data: googleData, error: googleError } = await supabase
            .from('jobs')
            .select('*')
            .eq('user_id', userInfo.id)
            .order('created_at', { ascending: false });
            
          if (!googleError && googleData) {
            console.log('Fetched jobs by Google ID:', googleData);
            setSavedJobs(googleData || []);
            return;
          }
        }
      }
      
      // Last resort: try by email if you have a user_email column
      const userInfoString = await AsyncStorage.getItem("userInfo");
      if (userInfoString) {
        const userInfo = JSON.parse(userInfoString);
        if (userInfo.email) {
          const { data: emailData, error: emailError } = await supabase
            .from('jobs')
            .select('*')
            .eq('user_email', userInfo.email) // Only if you have this column
            .order('created_at', { ascending: false });
            
          if (!emailError && emailData) {
            console.log('Fetched jobs by email:', emailData);
            setSavedJobs(emailData || []);
            return;
          }
        }
      }
      
      Alert.alert('Error', 'Failed to load saved jobs. Please try again.');
    } else {
      console.log('Fetched jobs:', data);
      setSavedJobs(data || []);
    }
  } catch (error) {
    console.error('Error fetching saved jobs:', error);
    Alert.alert('Error', 'Failed to load saved jobs. Please try again.');
  } finally {
    setIsLoading(false);
  }
};

  const applyFilters = () => {
    let filtered = savedJobs;

    // Apply search filter
    if (searchQuery.trim() !== '') {
      filtered = filtered.filter(job =>
        job.job_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.jobtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (job.link && job.link.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Apply status filter
    if (activeFilter !== 'All') {
      const now = new Date();
      filtered = filtered.filter(job => {
        if (!job.deadline) return activeFilter === 'All';
        
        const deadline = new Date(job.deadline);
        const daysDiff = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        
        switch (activeFilter) {
          case 'Active':
            return daysDiff >= 0;
          case 'Expired':
            return daysDiff < 0;
          case 'Recent':
            const createdAt = new Date(job.created_at);
            const daysSinceCreated = Math.ceil((now - createdAt) / (1000 * 60 * 60 * 24));
            return daysSinceCreated <= 7;
          default:
            return true;
        }
      });
    }

    setFilteredJobs(filtered);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchSavedJobs();
    setIsRefreshing(false);
  };

  const deleteSavedJob = async (jobId) => {
    Alert.alert(
      'Remove Job',
      'Are you sure you want to remove this job from your saved list?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('jobs')
                .delete()
                .eq('id', jobId);

              if (error) {
                console.error('Error deleting job:', error);
                Alert.alert('Error', 'Failed to remove job. Please try again.');
              } else {
                setSavedJobs(savedJobs.filter(job => job.id !== jobId));
                Alert.alert('Success', 'Job removed from saved list.');
              }
            } catch (error) {
              console.error('Error deleting job:', error);
              Alert.alert('Error', 'Failed to remove job. Please try again.');
            }
          }
        }
      ]
    );
  };

  const openJobLink = async (link) => {
    try {
      if (!link || link === '#') {
        Alert.alert('No Link Available', 'This job posting doesn\'t have a direct application link.');
        return;
      }

      let url = link;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = `https://${url}`;
      }

      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Cannot Open Link', 'Unable to open this job link. Please try again later.');
      }
    } catch (error) {
      console.error('Error opening link:', error);
      Alert.alert('Error', 'Failed to open the job link. Please try again.');
    }
  };

  const formatDeadline = (deadline) => {
    try {
      if (!deadline) return 'No deadline';
      
      const date = new Date(deadline);
      const now = new Date();
      
      if (isNaN(date.getTime())) {
        return 'No deadline';
      }
      
      const diffTime = date - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays < 0) {
        return 'Expired';
      } else if (diffDays === 0) {
        return 'Today';
      } else if (diffDays === 1) {
        return 'Tomorrow';
      } else if (diffDays <= 7) {
        return `${diffDays} days left`;
      } else {
        return date.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
        });
      }
    } catch (error) {
      console.error('Error formatting deadline:', error);
      return 'No deadline';
    }
  };

  const getDeadlineColor = (deadline) => {
    try {
      if (!deadline) return '#657786';
      
      const date = new Date(deadline);
      const now = new Date();
      const diffTime = date - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays < 0) return '#F45D22'; // Red for expired
      if (diffDays <= 3) return '#F59E0B'; // Orange for urgent
      return '#17BF63'; // Green for normal
    } catch (error) {
      return '#657786'; // Gray for unknown
    }
  };

  const formatSavedDate = (createdAt) => {
    try {
      const date = new Date(createdAt);
      const now = new Date();
      const diffTime = now - date;
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return 'Today';
      } else if (diffDays === 1) {
        return 'Yesterday';
      } else if (diffDays <= 7) {
        return `${diffDays} days ago`;
      } else {
        return date.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric'
        });
      }
    } catch (error) {
      return 'Recently';
    }
  };

  const SearchBar = () => (
    <View style={[styles.searchContainer, searchFocused && styles.searchContainerFocused]}>
      <View style={styles.searchIconContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
      </View>
      <TextInput
        style={styles.searchInput}
        placeholder="Search saved jobs..."
        placeholderTextColor="#657786"
        value={searchQuery}
        onChangeText={setSearchQuery}
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setSearchFocused(false)}
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity style={styles.clearButton} onPress={() => setSearchQuery('')}>
          <Text style={styles.clearIcon}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const FilterTabs = () => (
    <View style={styles.filterContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScrollContent}>
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[styles.filterItem, activeFilter === filter && styles.activeFilterItem]}
            onPress={() => setActiveFilter(filter)}
          >
            <Text style={[styles.filterText, activeFilter === filter && styles.activeFilterText]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const SavedJobCard = ({ item }) => (
    <View style={styles.jobCard}>
      <View style={styles.cardHeader}>
        <View style={styles.jobInfo}>
          <View style={styles.jobLogo}>
            <Text style={styles.jobLogoText}>
              {(item.job_title || item.jobtitle || 'Job').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.jobDetails}>
            <Text style={styles.jobTitle} numberOfLines={2}>
              {item.job_title || item.jobtitle || 'Untitled Job'}
            </Text>
            <Text style={styles.savedDate}>
              Saved {formatSavedDate(item.created_at)}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteSavedJob(item.id)}
        >
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.cardContent}>
        <View style={styles.deadlineContainer}>
          <Text style={styles.deadlineLabel}>Application Deadline:</Text>
          <Text style={[styles.deadlineValue, { color: getDeadlineColor(item.deadline) }]}>
            {item.deadline}
          </Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.applyButton}
          onPress={() => openJobLink(item.link)}
        >
          <Text style={styles.applyButtonText}>Apply Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📌</Text>
      <Text style={styles.emptyTitle}>No Saved Jobs</Text>
      <Text style={styles.emptyMessage}>
        You haven't saved any jobs yet. Start exploring opportunities and save the ones that interest you!
      </Text>
      <TouchableOpacity
        style={styles.exploreButton}
        onPress={() => navigation.navigate('Discover')}
      >
        <Text style={styles.exploreButtonText}>Explore Jobs</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Saved Jobs</Text>
          <Text style={styles.headerSubtitle}>Your bookmarked opportunities</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
        >
          <Text style={styles.refreshIcon}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Search Bar */}
        <SearchBar />

        {/* Filter Tabs */}
        <FilterTabs />

        {/* Results Count */}
        <Text style={styles.resultsCount}>
          {filteredJobs.length} job{filteredJobs.length !== 1 ? 's' : ''} found
        </Text>

        {/* Jobs List */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1DA1F2" />
            <Text style={styles.loadingText}>Loading saved jobs...</Text>
          </View>
        ) : filteredJobs.length === 0 ? (
          <EmptyState />
        ) : (
          <FlatList
            data={filteredJobs}
            renderItem={({ item }) => <SavedJobCard item={item} />}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            contentContainerStyle={styles.jobsList}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f8fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
  },
  backIcon: {
    fontSize: 20,
    color: '#1DA1F2',
    fontWeight: 'bold',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#14171a',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#657786',
    marginTop: 2,
  },
  refreshButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
  },
  refreshIcon: {
    fontSize: 20,
    color: '#1DA1F2',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 25,
    marginVertical: 16,
    paddingHorizontal: 16,
    height: 50,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchContainerFocused: {
    borderColor: '#1DA1F2',
    elevation: 4,
    shadowOpacity: 0.15,
  },
  searchIconContainer: {
    marginRight: 12,
  },
  searchIcon: {
    fontSize: 18,
    color: '#657786',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#14171a',
    paddingVertical: 0,
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e1e8ed',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  clearIcon: {
    fontSize: 12,
    color: '#657786',
    fontWeight: 'bold',
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterScrollContent: {
    paddingHorizontal: 4,
  },
  filterItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    minWidth: 70,
    alignItems: 'center',
  },
  activeFilterItem: {
    backgroundColor: '#1DA1F2',
    borderColor: '#1DA1F2',
  },
  filterText: {
    color: '#657786',
    fontWeight: '500',
    fontSize: 13,
  },
  activeFilterText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  resultsCount: {
    fontSize: 14,
    color: '#657786',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  jobsList: {
    paddingBottom: 20,
  },
  jobCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  jobInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  jobLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1DA1F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  jobLogoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  jobDetails: {
    flex: 1,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 4,
  },
  savedDate: {
    fontSize: 12,
    color: '#657786',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(244, 93, 34, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteIcon: {
    fontSize: 16,
  },
  cardContent: {
    marginBottom: 16,
  },
  deadlineContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f7f9fa',
    borderRadius: 8,
  },
  deadlineLabel: {
    fontSize: 12,
    color: '#657786',
    fontWeight: '500',
  },
  deadlineValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#1DA1F2',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    color: '#1DA1F2',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: 14,
    color: '#657786',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  exploreButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#1DA1F2',
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  exploreButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
});

export default Saved;