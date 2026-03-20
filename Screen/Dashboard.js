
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
  Image,
  Linking,
  Alert
} from 'react-native';

const { width, height } = Dimensions.get('window');
import { supabase } from '../lib/supabase'; // Import your Supabase client
import AsyncStorage from '@react-native-async-storage/async-storage';

const Dashboard = ({ navigation }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [userPreferences, setUserPreferences] = useState([]);
  const [filterByPreferences, setFilterByPreferences] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [activeTab, setActiveTab] = useState('Latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [opportunities, setOpportunities] = useState([]);
  const [showSidebar, setShowSidebar] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastFetchTime, setLastFetchTime] = useState(null);
  const [cachedData, setCachedData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Firecrawl API configuration
  const FIRECRAWL = "replace me";
  const FIRECRAWL_BASE_URL = 'https://api.firecrawl.dev/v1';
  //ChatGpt API
  // Add this after the Firecrawl configuration
  const OPENAI = "replace me";
  const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
  // Cache configuration
  const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes in milliseconds
  const CACHE_KEY = 'opportunities_cache';

  const categories = [
    'All', 'Job', 'Scholarship', 'Tender', 'Accelerator', 
    'Competition', 'Grant', 'Internship', 'Other'
  ];

  const menuItems = [
    { 
      id: 'discover',
      title: 'Discover',
      icon: '🔍',
      isActive: true,
      badge: 1
    },
    {
      id: 'preferences',
      title: 'Preferences',
      icon: '⚙️',
      isActive: false,
    },
    {
      id: 'saved',
      title: 'Saved & Alerts',
      icon: '📌',
      isActive: false,
      badge: 3
    },
    {
      id: 'agent',
      title: 'AI Apply Agent',
      icon: '🤖',
      isActive: false,
    }
  ];

  // Sample opportunities for fallback
  const sampleOpportunities = [
    {
      id: 1,
      title: 'Software Engineer',
      company: 'Rwanda Tech Solutions',
      type: 'Job',
      location: 'Kigali, Rwanda',
      salary: '$800-1200/month',
      deadline: '2025-08-15',
      tags: ['Full-time', 'Technology', 'Remote'],
      description: 'We are looking for a skilled software engineer to join our growing team.',
      link: 'https://www.jobinrwanda.com/job/software-engineer-rwanda-tech-solutions',
      requirements: 'Bachelor\'s degree in Computer Science, 2+ years experience'
    },
    {
      id: 2,
      title: 'Marketing Specialist',
      company: 'Digital Marketing Agency',
      type: 'Job',
      location: 'Kigali, Rwanda',
      salary: '$600-900/month',
      deadline: '2025-08-20',
      tags: ['Full-time', 'Marketing', 'Creative'],
      description: 'Join our marketing team to help drive brand awareness and customer acquisition.',
      link: 'https://www.jobinrwanda.com/job/marketing-specialist-digital-agency',
      requirements: 'Bachelor\'s degree in Marketing, Social media experience'
    }
  ];

  useEffect(() => {
    // Load cached data first, then fetch fresh data if needed
    loadCachedDataAndFetch();
    const initializeData = async () => {
    const preferences = await loadUserPreferences();
    setUserPreferences(preferences);
    await loadCachedDataAndFetch();
  };
   initializeData();
  }, []);

  useEffect(() => {
    // Only fetch when filters change if we have data
    if (opportunities.length > 0 || cachedData) {
      applyFiltersAndSorting();
    }
  }, [activeFilter, activeTab]);

  // Cache management functions
  const loadCachedDataAndFetch = async () => {
    try {
      // Load from cache first
      const cached = await loadFromCache();
      if (cached && cached.data && cached.timestamp) {
        const now = Date.now();
        const timeSinceCache = now - cached.timestamp;
        
        if (timeSinceCache < CACHE_DURATION) {
          console.log('Using cached data, cache is still valid');
          setCachedData(cached.data);
          setLastFetchTime(cached.timestamp);
          applyFiltersAndSorting(cached.data);
          setErrorMessage(''); // Clear any previous errors
          return;
        } else {
          console.log('Cache expired, fetching fresh data');
          setCachedData(cached.data); // Keep old data while fetching new
          applyFiltersAndSforting(cached.data);
        }
      }
      
      // Fetch fresh data
      await fetchOpportunities(false);
    } catch (error) {
      console.error('Error loading cached data:', error);
      await fetchOpportunities(false);
    }
  };

  const loadFromCache = async () => {
    try {
      // In a real app, you would use AsyncStorage here
      // For now, we'll use a simple in-memory cache
      return cachedData ? {
        data: cachedData,
        timestamp: lastFetchTime
      } : null;
    } catch (error) {
      console.error('Error loading from cache:', error);
      return null;
    }
  };

  const saveToCache = async (data) => {
    try {
      const cacheData = {
        data: data,
        timestamp: Date.now()
      };
      // In a real app, you would use AsyncStorage here
      setCachedData(data);
      setLastFetchTime(cacheData.timestamp);
      console.log('Data saved to cache');
    } catch (error) {
      console.error('Error saving to cache:', error);
    }
  };

// Updated applyFiltersAndSorting function to handle pre-filtered data
const applyFiltersAndSorting = (dataToFilter = null) => {
  // Use provided data, or fall back to opportunities state, cached data, or sample data
  const sourceData = dataToFilter || opportunities || cachedData || sampleOpportunities;
  
  console.log('Applying filters and sorting to', sourceData.length, 'opportunities');
  
  // Filter based on active filter (category)
  let filteredJobs = sourceData;
  if (activeFilter !== 'All') {
    filteredJobs = sourceData.filter(job => 
      job.type.toLowerCase().includes(activeFilter.toLowerCase())
    );
    console.log('After category filtering:', filteredJobs.length, 'opportunities');
  }
  
  // Sort based on active tab
  if (activeTab === 'Latest') {
    filteredJobs.sort((a, b) => new Date(b.deadline) - new Date(a.deadline));
  } else {
    filteredJobs.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }
  
  console.log('Final opportunities to display:', filteredJobs.length);
  setOpportunities(filteredJobs);
};

  // Updated Firecrawl API function with caching
  const fetchJobsFromFirecrawl = async () => {
    try {
      console.log('Starting Firecrawl extract API request...');
      
      // Step 1: Start the extraction job
      const extractResponse = await fetch(`${FIRECRAWL_BASE_URL}/extract`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${FIRECRAWL}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: "Please retrieve array of object where the first parameter is job title,second parameter is source link , third parameter Deadline and fourth parameter category. You should fetch only 10 latest jobs from: https://www.jobinrwanda.com/jobs/*"
        })
      });

      console.log('Extract response status:', extractResponse.status);

      if (!extractResponse.ok) {
        const errorText = await extractResponse.text();
        console.error('Extract API error response:', errorText);
        throw new Error(`Firecrawl extract error: ${extractResponse.status} - ${errorText}`);
      }

      const extractData = await extractResponse.json();
      console.log('Extract initial response:', extractData);

      // Check if we got an ID (async processing)
      if (extractData.id) {
        console.log('Got extraction ID:', extractData.id);
        
        // Step 2: Poll for results using the ID
        const results = await pollForExtractionResults(extractData.id);
        return results;
      } 
      // Check if extraction completed immediately
      else if (extractData.success && extractData.data) {
        console.log('Extraction completed immediately');
        const extractedJobs = processExtractedJobs(extractData.data);
        
        if (extractedJobs && extractedJobs.length > 0) {
          console.log(`Successfully extracted ${extractedJobs.length} jobs`);
          return extractedJobs;
        } else {
          throw new Error('No jobs found in extracted data');
        }
      } else {
        throw new Error('Extraction failed or returned invalid response');
      }

    } catch (error) {
      console.error('Firecrawl Extract API Error:', error);
      throw error;
    }
  };

  // Polling function remains the same
  const pollForExtractionResults = async (extractionId, maxAttempts = 10, interval = 3000) => {
    console.log(`Polling for extraction results with ID: ${extractionId}`);
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(`Polling attempt ${attempt}/${maxAttempts}`);
        
        const resultResponse = await fetch(`${FIRECRAWL_BASE_URL}/extract/${extractionId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${FIRECRAWL}`,
            'Content-Type': 'application/json',
          }
        });

        if (!resultResponse.ok) {
          const errorText = await resultResponse.text();
          // console.error(`Polling error (attempt ${attempt}):`, errorText);
          
          if (attempt === maxAttempts) {
            throw new Error(`Failed to get results after ${maxAttempts} attempts`);
          }
          continue;
        }

        const resultData = await resultResponse.json();
        console.log(`Polling result (attempt ${attempt}):`, resultData);

        if (resultData.status === 'completed' && resultData.success && resultData.data) {
          console.log('Extraction completed successfully!');
          const extractedJobs = processExtractedJobs(resultData.data);
          
          if (extractedJobs && extractedJobs.length > 0) {
            console.log(`Successfully extracted ${extractedJobs.length} jobs`);
            return extractedJobs;
          } else {
            throw new Error('No jobs found in extracted data');
          }
        }
        else if (resultData.status === 'failed') {
          throw new Error('Extraction job failed on Firecrawl servers');
        }
        else if (resultData.status === 'processing' || resultData.status === 'scraping') {
          console.log(`Extraction still in progress (${resultData.status}), waiting...`);
          
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, interval));
            continue;
          } else {
            throw new Error('Extraction timed out - still processing after maximum attempts');
          }
        }
        else {
          console.log('Unknown extraction status:', resultData.status);
          
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, interval));
            continue;
          } else {
            throw new Error(`Unknown extraction status: ${resultData.status}`);
          }
        }

      } catch (error) {
        console.error(`Error during polling attempt ${attempt}:`, error);
        
        if (attempt === maxAttempts) {
          throw error;
        }
        
        await new Promise(resolve => setTimeout(resolve, interval));
      }
    }

    throw new Error('Max polling attempts reached without success');
  };

  // Process extracted jobs function remains the same
 const processExtractedJobs = (extractedData) => {
  try {
    console.log('Processing extracted job data...');
    console.log('Extracted data type:', typeof extractedData);
    console.log('Extracted data:', extractedData);
    
    let jobsArray = [];
    
    if (Array.isArray(extractedData)) {
      jobsArray = extractedData;
    } else if (extractedData && typeof extractedData === 'object') {
      if (extractedData.jobs && Array.isArray(extractedData.jobs)) {
        jobsArray = extractedData.jobs;
      } else if (extractedData.results && Array.isArray(extractedData.results)) {
        jobsArray = extractedData.results;
      } else if (extractedData.data && Array.isArray(extractedData.data)) {
        jobsArray = extractedData.data;
      } else {
        const values = Object.values(extractedData);
        jobsArray = values.filter(item => 
          item && typeof item === 'object' && (item.title || item.jobTitle)
        );
      }
    }
    
    if (!Array.isArray(jobsArray) || jobsArray.length === 0) {
      console.log('No valid job array found in extracted data');
      return [];
    }

    console.log(`Found ${jobsArray.length} potential job entries`);

    return jobsArray
      .filter(job => job && typeof job === 'object')
      .map((job, index) => {
        const title = job.title || job.jobTitle || job.position || job.role || `Job Position ${index + 1}`;
        const company = job.company || job.companyName || job.employer || job.organization || 'Company Name';
        const location = job.location || job.jobLocation || job.city || job.address || 'Kigali, Rwanda';
        const salary = job.salary || job.salaryRange || job.compensation || job.pay || 'Competitive Salary';
        const deadline = job.deadline || job.applicationDeadline || job.closingDate || job.expires || '2025-08-31';
        const description = job.description || job.jobDescription || job.summary || job.details || 'Job opportunity from JobInRwanda.com';
        // FIX: Correctly map sourceLink to link property
        const link = job.sourceLink || job.url || job.jobLink || job.applicationLink || 'https://www.jobinrwanda.com/';
        const category = job.category || 'Job';

        console.log(`Processing job ${index + 1}: ${title} with link: ${link} and Category: ${category}`);

        return {
          id: index + 100,
          title: title,
          company: company,
           type: category, // Use the category from API
          location: location,
          salary: salary,
          deadline: deadline,
          tags: generateTags(job, title, company, location),
          description: description,
          link: link, // This is the correct property name
          sourceLink: link, // Keep both for compatibility
          requirements: job.requirements || job.qualifications || ''
        };
      })
      .filter(job => job.title && job.title !== 'Job Position undefined');

  } catch (error) {
    console.error('Error processing extracted job data:', error);
    return [];
  }
};
// Updated filterOpportunitiesByPreferences function
const filterOpportunitiesByPreferences = async (opportunities, userPreferences) => {
  if (!userPreferences || userPreferences.length === 0) {
    console.log('No user preferences found, returning all opportunities');
    return opportunities;
  }

  try {
    console.log('Filtering opportunities by preferences:', userPreferences);
    console.log('Total opportunities to filter:', opportunities.length);
    
    const prompt = `
You are an AI assistant that helps match job opportunities with user preferences.

User's Professional Preferences: ${userPreferences.join(', ')}

Job Opportunities to Filter:
${opportunities.map((job, index) => 
  `${index + 1}. Title: ${job.title} | Company: ${job.company} | Type: ${job.type} | Description: ${job.description || 'No description'} | Tags: ${job.tags ? job.tags.join(', ') : 'No tags'}`
).join('\n')}

Instructions:
1. Analyze each job opportunity against the user's preferences
2. Return ONLY the job numbers (e.g., "1,3,5") that are relevant to the user's preferences
3. A job is relevant if it matches ANY of the user's preferences or related fields
4. Be inclusive - if there's any reasonable connection, include the job
5. If no jobs match, return "NONE"
6. Return only the numbers separated by commas, no explanation

Example response: "1,2,4,7" or "NONE"
`;

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 200,
        temperature: 0.3
      })
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status);
      return opportunities; // Return all opportunities if filtering fails
    }

    const data = await response.json();
    const filterResult = data.choices[0].message.content.trim();
    
    console.log('ChatGPT filter result:', filterResult);

    if (filterResult === 'NONE') {
      console.log('No opportunities matched user preferences');
      return [];
    }

    // Parse the result and filter opportunities
    const selectedIndices = filterResult
      .split(',')
      .map(num => {
        const index = parseInt(num.trim()) - 1; // Convert to 0-based index
        return index;
      })
      .filter(index => index >= 0 && index < opportunities.length); // Filter valid indices

    console.log('Valid selected indices:', selectedIndices);

    const filteredOpportunities = selectedIndices.map(index => {
      const opportunity = opportunities[index];
      console.log(`Selected opportunity ${index + 1}: ${opportunity.title}`);
      return opportunity;
    });

    console.log(`Filtered ${opportunities.length} opportunities to ${filteredOpportunities.length} based on preferences`);
    
    // Log the titles of filtered opportunities for debugging
    console.log('Filtered opportunity titles:', filteredOpportunities.map(opp => opp.title));
    
    return filteredOpportunities;

  } catch (error) {
    console.error('Error filtering opportunities by preferences:', error);
    return opportunities; // Return all opportunities if filtering fails
  }
};




const loadUserPreferences = async () => {
  try {
    const USER_ID = await AsyncStorage.getItem("userID");
    if (!USER_ID) {
      console.log('No user ID found');
      return [];
    }

    const { data: preferences, error } = await supabase
      .from('preference')
      .select('keyword')
      .eq('user_id', USER_ID);

    if (error) {
      console.error('Error loading user preferences:', error);
      return [];
    }

    const userPreferences = preferences ? preferences.map(pref => pref.keyword) : [];
    console.log('Loaded user preferences:', userPreferences);
    return userPreferences;

  } catch (error) {
    console.error('Error in loadUserPreferences:', error);
    return [];
  }
};
  const handleMenuItemPress = (item) => {
    if (item.id === 'preferences') {
      navigation.navigate('Preferences');
    } else if (item.id === 'discover') {
      navigation.navigate('Discover');
    } else if (item.id === 'saved') {
      navigation.navigate('Saved');
    } else if (item.id === 'agent') {
      navigation.navigate('Agent');
    }
  };

  // Generate tags function remains the same
  const generateTags = (job, title, company, location) => {
    const tags = [];
    
    tags.push('Full-time', 'Rwanda');
    
    const titleLower = title.toLowerCase();
    if (titleLower.includes('developer') || titleLower.includes('engineer')) {
      tags.push('Technology');
    }
    if (titleLower.includes('senior') || titleLower.includes('lead')) {
      tags.push('Senior Level');
    }
    if (titleLower.includes('junior')) {
      tags.push('Entry Level');
    }
    if (titleLower.includes('remote')) {
      tags.push('Remote');
    }
    if (titleLower.includes('manager')) {
      tags.push('Management');
    }
    
    if (location.toLowerCase().includes('kigali')) {
      tags.push('Kigali');
    }
    
    if (job.tags && Array.isArray(job.tags)) {
      tags.push(...job.tags);
    }
    
    return [...new Set(tags)].slice(0, 5);
  };

  // Mock API function for fallback
  const fetchJobsFromMockAPI = async () => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return sampleOpportunities;
  };

  // Updated main fetch function with caching
// Updated fetchOpportunities function with better preference filtering integration
const fetchOpportunities = async (forceRefresh = false) => {
  // Check if we need to fetch new data
  if (!forceRefresh && cachedData && lastFetchTime) {
    const timeSinceLastFetch = Date.now() - lastFetchTime;
    if (timeSinceLastFetch < CACHE_DURATION) {
      console.log('Using cached data, still within cache duration');
      
      // Apply preference filtering to cached data if needed
      if (filterByPreferences && userPreferences.length > 0) {
        console.log('Applying preference filter to cached data');
        setErrorMessage('Filtering cached data by your preferences...');
        const sourceData = cachedData || sampleOpportunities;
        const filteredData = await filterOpportunitiesByPreferences(sourceData, userPreferences);
        applyFiltersAndSorting(filteredData);
        setErrorMessage('');
      } else {
        applyFiltersAndSorting();
      }
      return;
    }
  }

  setIsLoading(true);
  setHasError(false);
  setErrorMessage('');
  
  try {
    let jobsData = [];
    
    try {
      console.log('Fetching fresh data from Firecrawl API...');
      setErrorMessage('Fetching latest opportunities...');
      
      jobsData = await fetchJobsFromFirecrawl();
      console.log('Firecrawl fetch successful, got', jobsData.length, 'jobs');
      
    } catch (firecrawlError) {
      console.log('Firecrawl failed, using cached/mock data...', firecrawlError.message);
      setErrorMessage('Live scraping unavailable, showing cached data...');
      
      // Use cached data if available, otherwise use mock data
      if (cachedData && cachedData.length > 0) {
        jobsData = cachedData.filter(job => job.id >= 100); // Filter out sample data
      } else {
        jobsData = await fetchJobsFromMockAPI();
      }
      setHasError(true);
    }

    // Combine with sample opportunities
    const allOpportunities = [...jobsData, ...sampleOpportunities];
    
    // Apply preference-based filtering BEFORE caching and applying other filters
    let finalOpportunities = allOpportunities;
    if (filterByPreferences && userPreferences.length > 0) {
      setErrorMessage('Filtering opportunities by your preferences...');
      console.log('Applying preference filtering to all opportunities');
      finalOpportunities = await filterOpportunitiesByPreferences(allOpportunities, userPreferences);
      console.log('After preference filtering, final opportunities:', finalOpportunities.length);
    }
    
    // Save to cache (save all opportunities, not just filtered ones)
    await saveToCache(allOpportunities);
    
    // Apply filters and sorting to the final set
    applyFiltersAndSorting(finalOpportunities);
    setIsLoading(false);
    setErrorMessage('');
    
    console.log('Successfully loaded and filtered opportunities');
    
  } catch (error) {
    console.error('Error fetching opportunities:', error);
    setHasError(true);
    setIsLoading(false);
    setErrorMessage(error.message || 'Failed to fetch job opportunities');
    
    // Fallback to cached data or sample data
    if (cachedData && cachedData.length > 0) {
      if (filterByPreferences && userPreferences.length > 0) {
        const filtered = await filterOpportunitiesByPreferences(cachedData, userPreferences);
        applyFiltersAndSorting(filtered);
      } else {
        applyFiltersAndSorting();
      }
    } else {
      setOpportunities(sampleOpportunities);
    }
  }
};

  // Function to handle opening links
 const openJobLink = async (link) => {
  try {
    if (!link || link === '#') {
      Alert.alert('No Link Available', 'This job posting doesn\'t have a direct application link.');
      return;
    }

    // Ensure the link has a protocol
    let url = link;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = `https://${url}`;
    }

    console.log('Opening job link:', url);
    
    // Check if the link can be opened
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
    const date = new Date(deadline);
    const now = new Date();
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return deadline; // Return original if invalid date
    }
    
    // Calculate days difference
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
      // Format as readable date
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  } catch (error) {
    console.error('Error formatting deadline:', error);
    return deadline; // Return original if formatting fails
  }
};

  // Function to handle manual refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchOpportunities(true); // Force refresh
    setIsRefreshing(false);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query.trim() === '') {
      applyFiltersAndSorting();
    } else {
      const sourceData = cachedData || sampleOpportunities;
      const filtered = sourceData.filter(opp =>
        opp.title.toLowerCase().includes(query.toLowerCase()) ||
        opp.company.toLowerCase().includes(query.toLowerCase()) ||
        opp.location.toLowerCase().includes(query.toLowerCase()) ||
        opp.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
      );
      setOpportunities(filtered);
    }
  };
  const saveOpportunity = async (item) => {
  try {
    const User_ID=await AsyncStorage.getItem("userID")
    console.log('Saving opportunity for user:', User_ID);
    console.log('Saving opportunity:', item);
    const { data, error } = await supabase
      .from('jobs')
      .insert([
        {
          user_id: User_ID,
          jobtitle: item.title,
          deadline: item.deadline,
          link: item.link
        }
      ])
      .select()

    if (error) {
      console.error('Error saving opportunity:', error)
      Alert.alert('Error', 'Failed to save opportunity. Please try again.')
    } else {
      console.log('Opportunity saved successfully:', data)
      Alert.alert('Success', 'Opportunity saved successfully!')
    }
  } catch (error) {
    console.error('Error saving opportunity:', error)
    Alert.alert('Error', 'Failed to save opportunity. Please try again.')
  }
};

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    applyFiltersAndSorting();
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    applyFiltersAndSorting();
  };

  const handleRetry = () => {
    fetchOpportunities(true);
  };

  const toggleSidebar = () => {
    setShowSidebar(!showSidebar);
  };

  const handleLogout = async () => {
    try {
      console.log("Logout pressed");
      navigation.navigate('Login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };     





  // Enhanced Search Bar Component
  const SearchBar = () => (
    <View style={[styles.searchContainer, searchFocused && styles.searchContainerFocused]}>
      <View style={styles.searchIconContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
      </View>
      <TextInput
        style={styles.searchInput}
        placeholder="Search opportunities, companies, skills..."
        placeholderTextColor="#657786"
        value={searchQuery}
        onChangeText={handleSearch}
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setSearchFocused(false)}
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity 
          style={styles.clearButton}
          onPress={() => handleSearch('')}
        >
          <Text style={styles.clearIcon}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
  // Add this after the SearchBar component
const TabNavigation = () => (
  <View style={styles.tabNavigationContainer}>
    <View style={styles.tabWrapper}>
      <TouchableOpacity 
        style={[
          styles.tabItem,
          !filterByPreferences && styles.activeTabItem
        ]}
        onPress={() => {
          setFilterByPreferences(false);
          fetchOpportunities(true);
        }}
      >
        <Text style={[
          styles.tabText,
          !filterByPreferences && styles.activeTabText
        ]}>
          📋 All
        </Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={[
          styles.tabItem,
          filterByPreferences && styles.activeTabItem
        ]}
        onPress={() => {
          setFilterByPreferences(true);
          fetchOpportunities(true);
        }}
      >
        <Text style={[
          styles.tabText,
          filterByPreferences && styles.activeTabText
        ]}>
          🎯 Personalized
        </Text>
        {userPreferences.length > 0 && (
          <View style={styles.preferenceBadge}>
            <Text style={styles.preferenceBadgeText}>
              {userPreferences.length}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  </View>
);

  // Enhanced Category Filter Component
  const CategoryFilter = () => (
    <View style={styles.categoryContainer}>
      <Text style={styles.categoryTitle}>Categories</Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScrollContent}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryItem,
              activeFilter === category && styles.activeCategoryItem
            ]}
            onPress={() => handleFilterChange(category)}
          >
            <Text style={[
              styles.categoryText,
              activeFilter === category && styles.activeCategoryText
            ]}>
              {category}
            </Text>
            {activeFilter === category && (
              <View style={styles.categoryIndicator} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  // Enhanced Opportunity Card Component
 const OpportunityCard = ({ item, index }) => (
  <TouchableOpacity 
    style={[styles.opportunityCard, { marginTop: index === 0 ? 0 : 16 }]}
    onPress={() => openJobLink(item.link)}
  >
    <View style={styles.cardHeader}>
      <View style={styles.companyInfo}>
        <View style={styles.companyLogo}>
          <Text style={styles.companyLogoText}>
            {item.title ? item.title.charAt(0).toUpperCase() : item.title.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.companyDetails}>
          <Text style={styles.opportunityTitle}>{item.title}</Text>
          <Text style={styles.opportunityLocation}>{item.location}</Text>
        </View>
      </View>
      <View style={[styles.typeTag, { backgroundColor: getTypeColor(item.type) }]}>
        <Text style={styles.typeText}>{item.type}</Text>
      </View>
    </View>
    
    
    
   
    
    {/* Footer with Salary and Deadline */}
    <View style={styles.cardFooter}>
      
      <View style={styles.deadlineInfo}>
        <Text style={styles.deadlineLabel}>Deadline:</Text>
        <Text>
          {item.deadline}
        </Text>
      </View>
    </View>
    
    <View style={styles.cardActions}>
      <TouchableOpacity style={styles.saveButton} onPress={()=>saveOpportunity(item)}>
        <Text style={styles.saveIcon}>🔖</Text>
        <Text style={styles.saveText}>Save</Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.applyButton}
        onPress={() => openJobLink(item.link)}
             >
        <Text style={styles.applyText}>
         Apply Now
        </Text>
      </TouchableOpacity>
    </View>
  </TouchableOpacity>
);


  const getTypeColor = (type) => {
    const colors = {
      'Job': '#1DA1F2',
      'Scholarship': '#17BF63',
      'Competition': '#F45D22',
      'Grant': '#8B5CF6',
      'Internship': '#F59E0B',
      'Fellowship': '#EC4899',
      'Tender': '#6B7280',
      'Accelerator': '#10B981'
    };
    return colors[type] || '#657786';
  };

  // Enhanced Error State Component
  const ErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorIcon}>⚠️</Text>
      <Text style={styles.errorTitle}>Oops! Something went wrong</Text>
      <Text style={styles.errorMessage}>
        {errorMessage || 'We couldn\'t load the opportunities. Please check your connection and try again.'}
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
        <Text style={styles.retryText}>🔄 Try Again</Text>
      </TouchableOpacity>
      {hasError && opportunities.length > 0 && (
        <Text style={styles.fallbackMessage}>
          Showing cached results while we reconnect...
        </Text>
      )}
    </View>
  );

  const renderMenuItem = (item) => {
    return (
      <TouchableOpacity 
        key={item.id} 
        style={[styles.menuItem, item.isActive && styles.activeMenuItem]}
        onPress={() => handleMenuItemPress(item)}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.menuIcon}>{item.icon}</Text>
          {item.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.menuItemText, item.isActive && styles.activeMenuItemText]}>
          {item.title}
        </Text>
      </TouchableOpacity>
    );
  };

  // Mobile sidebar
  const renderSidebar = () => {
    if (!showSidebar) return null;

    return (
      <TouchableOpacity 
        style={styles.overlay}
        activeOpacity={1}
        onPress={toggleSidebar}
      >
        <View style={styles.sidebar}>
          <View style={styles.sidebarHeader}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>O</Text>
            </View>
            <View>
              <Text style={styles.sidebarTitle}>Oppline.ai</Text>
              <Text style={styles.sidebarSubtitle}>Discover opportunities</Text>
            </View>
          </View>
          
          <ScrollView style={styles.menuContainer}>
            {menuItems.map(renderMenuItem)}
          </ScrollView>
          
          <View style={styles.planContainer}>
            <Text style={styles.planTitle}>🚀 Upgrade Your Plan</Text>
            <Text style={styles.planText}>
              Starter ($2.99/mo) or Premium ($4.99/mo) with AI Apply Agent access.
            </Text>
            <View style={styles.progressBar}>
              <View style={styles.progressIndicator} />
            </View>
            <Text style={styles.progressText}>3 of 10 applications used</Text>
          </View>
          
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutIcon}>🚪</Text>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f8fa" />
      
      {/* Enhanced Mobile Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuButton}>
          <Text style={styles.hamburgerIcon}>☰</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerLogo}>Oppline.ai</Text>
          <Text style={styles.tagline}>Discover your next opportunity</Text>
        </View>
        {/* <TouchableOpacity style={styles.notificationButton}>
          <Text style={styles.notificationIcon}>🔔</Text>
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationBadgeText}>2</Text>
          </View>
        </TouchableOpacity> */}
      </View>
      
      {/* Main Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search Bar */}
        <SearchBar />
        <TabNavigation />

        {/* Enhanced Tab Selector */}
        {/* <View style={styles.tabContainer}>
          <View style={styles.tabWrapper}>
            <TouchableOpacity 
              style={[
                styles.tab, 
                activeTab === 'Latest' && styles.activeTab
              ]}
              onPress={() => handleTabChange('Latest')}
            >
              <Text style={[
                styles.tabText,
                activeTab === 'Latest' && styles.activeTabText
              ]}>✨ Latest</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[
                styles.tab, 
                activeTab === 'Recent' && styles.activeTab
              ]}
              onPress={() => handleTabChange('Recent')}
            >
              <Text style={[
                styles.tabText,
                activeTab === 'Recent' && styles.activeTabText
              ]}>🕒 Recent</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.resultsCount}>
            {opportunities.length} opportunities found
          </Text>
        </View> */}

        {/* Category Filters */}
        <CategoryFilter />

        {/* Content Area */}
        <View style={styles.opportunitiesContainer}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#1DA1F2" />
              <Text style={styles.loadingText}>🔍 Fetching latest opportunities...</Text>
              <Text style={styles.loadingSubtext}>Connecting to job sources</Text>
            </View>
          ) : hasError && opportunities.length === 0 ? (
            <ErrorState />
          ) : opportunities.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>No opportunities found</Text>
              <Text style={styles.emptyMessage}>
                Try adjusting your search or filters to find more opportunities.
              </Text>
              <TouchableOpacity style={styles.refreshButton} onPress={fetchOpportunities}>
                <Text style={styles.refreshText}>🔄 Refresh Jobs</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {hasError && (
                <View style={styles.warningBanner}>
                  <Text style={styles.warningText}>
                    ⚠️ Using demo data. Live job scraping temporarily unavailable.
                  </Text>
                </View>
              )}
              <FlatList
                data={opportunities}
                renderItem={({ item, index }) => <OpportunityCard item={item} index={index} />}
                keyExtractor={(item) => item.id.toString()}
                scrollEnabled={false}
                contentContainerStyle={styles.opportunityList}
              />
            </>
          )}
        </View>
      </ScrollView>

      {/* Sidebar Modal */}
      {renderSidebar()}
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
  menuButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
  },
  hamburgerIcon: {
    fontSize: 20,
    color: '#1DA1F2',
    fontWeight: 'bold',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 10,
    marginTop:10
  },
  headerLogo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1DA1F2',
  },
  tagline: {
    fontSize: 11,
    color: '#657786',
    marginTop: 2,
  },
  notificationButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
    position: 'relative',
  },
  notificationIcon: {
    fontSize: 18,
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ff4757',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    fontSize: 10,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  // Enhanced Search Bar Styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 25,
    marginTop: 16,
    marginBottom: 16,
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

  // Enhanced Tab Styles
  tabContainer: {
    marginBottom: 20,
  },
  tabWrapper: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 25,
    padding: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 21,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#1DA1F2',
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  tabText: {
    color: '#657786',
    fontWeight: '600',
    fontSize: 14,
  },
  activeTabText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  resultsCount: {
    fontSize: 12,
    color: '#657786',
    textAlign: 'center',
    marginTop: 8,
  },

  // Enhanced Category Styles
  categoryContainer: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  categoryScrollContent: {
    paddingHorizontal: 4,
  },
  categoryItem: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    position: 'relative',
    minWidth: 80,
    alignItems: 'center',
  },
  activeCategoryItem: {
    backgroundColor: '#1DA1F2',
    borderColor: '#1DA1F2',
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  categoryText: {
    color: '#657786',
    fontWeight: '500',
    fontSize: 13,
  },
  activeCategoryText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  categoryIndicator: {
    position: 'absolute',
    top: -2,
    alignSelf: 'center',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
  },

  // Enhanced Opportunity Card Styles
  opportunitiesContainer: {
    flex: 1,
    paddingBottom: 20,
  },
  opportunityList: {
    paddingBottom: 20,
  },
  opportunityCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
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
  companyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  companyLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1DA1F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  companyLogoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  companyDetails: {
    flex: 1,
  },
  companyName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#14171a',
  },
  opportunityLocation: {
    fontSize: 12,
    color: '#657786',
    marginTop: 2,
  },
  typeTag: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  typeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  opportunityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 8,
    lineHeight: 24,
  },
  opportunityDescription: {
    fontSize: 14,
    color: '#657786',
    lineHeight: 20,
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  tag: {
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#1DA1F2',
  },
  moreTagsText: {
    fontSize: 11,
    color: '#657786',
    alignSelf: 'center',
    marginLeft: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f7f9fa',
  },
  rewardInfo: {
    flex: 1,
  },
  rewardLabel: {
    fontSize: 11,
    color: '#657786',
    marginBottom: 2,
  },
  rewardValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#17BF63',
  },
  deadlineInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },
  deadlineLabel: {
    fontSize: 11,
    color: '#657786',
    marginBottom: 2,
  },
  deadlineValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F45D22',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
    flex: 0.4,
    justifyContent: 'center',
  },
  saveIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  saveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1DA1F2',
  },
  applyButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#1DA1F2',
    flex: 0.55,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  applyText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },

  // Loading and Error States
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
    textAlign: 'center',
  },
  loadingSubtext: {
    marginTop: 8,
    color: '#657786',
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: '#657786',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#1DA1F2',
  },
  retryText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  fallbackMessage: {
    fontSize: 12,
    color: '#F45D22',
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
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
    fontSize: 18,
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
  refreshButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#17BF63',
  },
  refreshText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  warningBanner: {
    backgroundColor: 'rgba(244, 93, 34, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#F45D22',
  },
  warningText: {
    fontSize: 12,
    color: '#F45D22',
    textAlign: 'center',
  },
  
  // Enhanced Sidebar Styles
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1000,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: '85%',
    backgroundColor: '#ffffff',
    paddingVertical: 24,
    paddingHorizontal: 20,
    zIndex: 1001,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f7f9fa',
  },
  logoContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1DA1F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#14171a',
  },
  sidebarSubtitle: {
    fontSize: 12,
    color: '#657786',
    marginTop: 2,
  },
  menuContainer: {
    flex: 1,
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  activeMenuItem: {
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(29, 161, 242, 0.2)',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f7f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  menuIcon: {
    fontSize: 18,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ff4757',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  menuItemText: {
    fontSize: 16,
    color: '#14171a',
    fontWeight: '500',
  },
  activeMenuItemText: {
    color: '#1DA1F2',
    fontWeight: '600',
  },
  planContainer: {
    borderTopWidth: 1,
    borderTopColor: '#f7f9fa',
    paddingTop: 24,
    paddingHorizontal: 12,
    marginBottom: 24,
    backgroundColor: 'rgba(29, 161, 242, 0.05)',
    borderRadius: 12,
    padding: 16,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 8,
  },
  planText: {
    fontSize: 12,
    color: '#657786',
    lineHeight: 16,
    marginBottom: 16,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e1e8ed',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressIndicator: {
    height: '100%',
    width: '30%',
    backgroundColor: '#1DA1F2',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 10,
    color: '#657786',
    textAlign: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#f7f9fa',
    marginTop: 16,
  },
  logoutIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  logoutText: {
    fontSize: 14,
    color: '#657786',
    fontWeight: '500',
  },
  tabNavigationContainer: {
    marginBottom: 16,
  },
  tabWrapper: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  activeTabItem: {
    backgroundColor: '#1DA1F2',
    elevation: 2,
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  tabText: {
    color: '#657786',
    fontWeight: '600',
    fontSize: 14,
  },
  activeTabText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  preferenceBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  preferenceBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
export default Dashboard;