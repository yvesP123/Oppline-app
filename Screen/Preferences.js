import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase'; // Import your Supabase client

const Preferences = () => {
  const navigation = useNavigation();
  
  // Define the user ID - you might want to get this from context, props, or auth state
  
  // const USER_ID = '4581ed17-0796-4e09-9ad0-6ffbd7c1b582';
  
  // Professional keywords organized by categories
  const keywordCategories = {
    'Technology & IT': [
      'Software Engineering', 'Web Development', 'Mobile Development', 'Data Science',
      'Machine Learning', 'Artificial Intelligence', 'Cybersecurity', 'DevOps',
      'Cloud Computing', 'Database Administration', 'UI/UX Design', 'System Administration',
      'Network Engineering', 'Product Management', 'Quality Assurance', 'Frontend Developer',
      'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'IT Support'
    ],
    'Business & Finance': [
      'Accounting', 'Financial Analyst', 'Investment Banking', 'Marketing Manager',
      'Business Analyst', 'Project Manager', 'Sales Representative', 'HR Manager',
      'Operations Manager', 'Business Development', 'Financial Planning', 'Audit',
      'Risk Management', 'Compliance', 'Corporate Finance', 'Treasury', 'Tax Specialist'
    ],
    'Healthcare & Medical': [
      'Registered Nurse', 'Medical Doctor', 'Pharmacist', 'Medical Technologist',
      'Physical Therapist', 'Occupational Therapist', 'Medical Assistant', 'Radiologist',
      'Laboratory Technician', 'Healthcare Administrator', 'Public Health', 'Dentist',
      'Veterinarian', 'Mental Health Counselor', 'Nutritionist', 'Medical Research'
    ],
    'Education & Research': [
      'Teacher', 'Professor', 'Research Scientist', 'Academic Researcher', 'Tutor',
      'Educational Administrator', 'School Counselor', 'Curriculum Developer',
      'Training Specialist', 'Educational Technology', 'Library Science', 'Student Affairs'
    ],
    'Engineering & Construction': [
      'Civil Engineer', 'Mechanical Engineer', 'Electrical Engineer', 'Chemical Engineer',
      'Environmental Engineer', 'Architect', 'Construction Manager', 'Surveyor',
      'Project Engineer', 'Safety Engineer', 'Structural Engineer', 'Industrial Engineer'
    ],
    'Government & Public Service': [
      'Public Administration', 'Policy Analyst', 'Government Relations', 'Social Worker',
      'Legal Assistant', 'Court Reporter', 'Urban Planning', 'Environmental Protection',
      'Emergency Management', 'Public Safety', 'Immigration Services', 'Tax Administration'
    ],
    'Media & Creative': [
      'Graphic Designer', 'Content Writer', 'Video Editor', 'Photographer', 'Journalist',
      'Social Media Manager', 'Digital Marketing', 'Brand Manager', 'Creative Director',
      'Public Relations', 'Event Coordinator', 'Technical Writer'
    ],
    'Skilled Trades': [
      'Electrician', 'Plumber', 'Carpenter', 'Mechanic', 'Welder', 'HVAC Technician',
      'Maintenance Technician', 'Security Guard', 'Driver', 'Logistics Coordinator'
    ]
  };

  // Flatten all keywords for easier management
  const getAllKeywords = () => {
    return Object.values(keywordCategories).flat();
  };

  const [selectedKeywords, setSelectedKeywords] = useState([]);
  const [allKeywords, setAllKeywords] = useState(getAllKeywords());
  const [customKeyword, setCustomKeyword] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load existing preferences on component mount
  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setIsLoading(true);
      
      // Fetch preferences for the specific user
    const USER_ID=await AsyncStorage.getItem("userID");
    console.log('Loading preferences for user ID:', USER_ID);
      const { data: preferences, error } = await supabase
        .from('preference')
        .select('keyword')
        .eq('user_id', USER_ID);

      if (error) {
        console.error('Error loading preferences:', error);
        Alert.alert('Error', 'Failed to load preferences');
        return;
      }

      if (preferences && preferences.length > 0) {
        const savedKeywords = preferences.map(pref => pref.keyword);
        setSelectedKeywords(savedKeywords);
        
        // Add any custom keywords that aren't in the default list
        const customKeywords = savedKeywords.filter(keyword => 
          !getAllKeywords().includes(keyword)
        );
        
        if (customKeywords.length > 0) {
          setAllKeywords(prev => [...prev, ...customKeywords]);
        }
      }
    } catch (error) {
      console.error('Error in loadPreferences:', error);
      Alert.alert('Error', 'Failed to load preferences');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleKeyword = (keyword) => {
    setSelectedKeywords(prev => {
      if (prev.includes(keyword)) {
        return prev.filter(k => k !== keyword);
      } else {
        return [...prev, keyword];
      }
    });
  };

  const addCustomKeyword = () => {
    const trimmedKeyword = customKeyword.trim();
    
    if (!trimmedKeyword) {
      Alert.alert('Error', 'Please enter a keyword');
      return;
    }

    if (allKeywords.some(k => k.toLowerCase() === trimmedKeyword.toLowerCase())) {
      Alert.alert('Error', 'This keyword already exists');
      return;
    }

    // Add to all keywords list
    setAllKeywords(prev => [...prev, trimmedKeyword]);
    
    // Automatically select the new keyword
    setSelectedKeywords(prev => [...prev, trimmedKeyword]);
    
    // Clear the input
    setCustomKeyword('');
    
    Alert.alert('Success', `"${trimmedKeyword}" has been added and selected`);
  };

  const savePreferencesToSupabase = async () => {
    try {
      setIsSaving(true);
      const USER_ID = await AsyncStorage.getItem("userID");
      
      // First, delete existing preferences for this user
      const { error: deleteError } = await supabase
        .from('preference')
        .delete()
        .eq('user_id', USER_ID);

      if (deleteError) {
        console.error('Error deleting existing preferences:', deleteError);
        Alert.alert('Error', 'Failed to update preferences');
        return false;
      }

      // Insert new preferences with user_id
      if (selectedKeywords.length > 0) {
        const preferencesToInsert = selectedKeywords.map(keyword => ({
          user_id: USER_ID,
          keyword: keyword
        }));

        const { error: insertError } = await supabase
          .from('preference')
          .insert(preferencesToInsert);

        if (insertError) {
          console.error('Error inserting preferences:', insertError);
          Alert.alert('Error', 'Failed to save preferences');
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error in savePreferencesToSupabase:', error);
      Alert.alert('Error', 'An unexpected error occurred');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (selectedKeywords.length === 0) {
      Alert.alert('Error', 'Please select at least one keyword');
      return;
    }
    
    const success = await savePreferencesToSupabase();
    
    if (success) {
      Alert.alert(
        'Preferences Saved Successfully! 🎉',
        `You have selected ${selectedKeywords.length} keywords to personalize your job and opportunity recommendations.`,
        [
          { 
            text: 'OK', 
            onPress: () => {
              // Optionally navigate back or to another screen
              // navigation.goBack();
            }
          }
        ]
      );
    }
  };

  const clearAll = () => {
    setSelectedKeywords([]);
  };

  const selectAll = () => {
    setSelectedKeywords([...allKeywords]);
  };

  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const selectCategoryKeywords = (category) => {
    const categoryKeywords = keywordCategories[category];
    setSelectedKeywords(prev => {
      const newSelected = [...prev];
      categoryKeywords.forEach(keyword => {
        if (!newSelected.includes(keyword)) {
          newSelected.push(keyword);
        }
      });
      return newSelected;
    });
  };

  const renderKeyword = (keyword) => {
    const isSelected = selectedKeywords.includes(keyword);
    return (
      <TouchableOpacity
        key={keyword}
        style={[
          styles.keywordChip,
          isSelected && styles.selectedKeywordChip
        ]}
        onPress={() => toggleKeyword(keyword)}
      >
        <Text style={[
          styles.keywordText,
          isSelected && styles.selectedKeywordText
        ]}>
          {keyword}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderCategory = (category) => {
    const isExpanded = expandedCategories[category];
    const categoryKeywords = keywordCategories[category];
    const selectedInCategory = categoryKeywords.filter(k => selectedKeywords.includes(k)).length;

    return (
      <View key={category} style={styles.categoryContainer}>
        <View style={styles.categoryHeader}>
          <TouchableOpacity
            style={styles.categoryTitleContainer}
            onPress={() => toggleCategory(category)}
          >
            <Text style={styles.categoryTitle}>{category}</Text>
            <Text style={styles.categoryCount}>
              {selectedInCategory}/{categoryKeywords.length}
            </Text>
            <Text style={styles.expandIcon}>
              {isExpanded ? '▼' : '▶'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.selectCategoryButton}
            onPress={() => selectCategoryKeywords(category)}
          >
            <Text style={styles.selectCategoryText}>Select All</Text>
          </TouchableOpacity>
        </View>
        
        {isExpanded && (
          <View style={styles.categoryKeywords}>
            {categoryKeywords.map(renderKeyword)}
          </View>
        )}
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1DA1F2" />
        <Text style={styles.loadingText}>Loading preferences...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Job Preferences</Text>
          <Text style={styles.headerSubtitle}>Customize your opportunity feed</Text>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{selectedKeywords.length}</Text>
            <Text style={styles.statLabel}>Selected</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{allKeywords.length}</Text>
            <Text style={styles.statLabel}>Available</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{Object.keys(keywordCategories).length}</Text>
            <Text style={styles.statLabel}>Categories</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Professional Keywords</Text>
          <Text style={styles.sectionDescription}>
            Select keywords that match your career interests. These help us find relevant jobs, scholarships, opportunities, and tenders for you.
          </Text>
          
          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionButton} onPress={selectAll}>
              <Text style={styles.actionButtonText}>✓ Select All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={clearAll}>
              <Text style={styles.actionButtonText}>✗ Clear All</Text>
            </TouchableOpacity>
          </View>

          {/* Add Custom Keyword Section */}
          <View style={styles.customKeywordSection}>
            <Text style={styles.customKeywordTitle}>💡 Add Custom Keyword</Text>
            <Text style={styles.customKeywordDescription}>
              Don't see what you're looking for? Add your own professional keyword.
            </Text>
            <View style={styles.customKeywordContainer}>
              <TextInput
                style={styles.customKeywordInput}
                placeholder="e.g., Blockchain Developer, Grant Writer..."
                value={customKeyword}
                onChangeText={setCustomKeyword}
                onSubmitEditing={addCustomKeyword}
                returnKeyType="done"
                maxLength={50}
              />
              <TouchableOpacity 
                style={[
                  styles.addButton,
                  !customKeyword.trim() && styles.disabledAddButton
                ]}
                onPress={addCustomKeyword}
                disabled={!customKeyword.trim()}
              >
                <Text style={[
                  styles.addButtonText,
                  !customKeyword.trim() && styles.disabledAddButtonText
                ]}>
                  Add
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Categories */}
          <View style={styles.categoriesContainer}>
            {Object.keys(keywordCategories).map(renderCategory)}
          </View>
        </View>
      </ScrollView>

      {/* Save Button */}
      <View style={styles.saveContainer}>
        <TouchableOpacity 
          style={[
            styles.saveButton,
            (selectedKeywords.length === 0 || isSaving) && styles.disabledSaveButton
          ]}
          onPress={handleSave}
          disabled={selectedKeywords.length === 0 || isSaving}
        >
          {isSaving ? (
            <View style={styles.savingContainer}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={styles.saveButtonText}>Saving...</Text>
            </View>
          ) : (
            <Text style={[
              styles.saveButtonText,
              selectedKeywords.length === 0 && styles.disabledSaveButtonText
            ]}>
              💾 Save My Preferences ({selectedKeywords.length})
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
  },
  savingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 20,
    color: '#475569',
    fontWeight: 'bold',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  content: {
    flex: 1,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    margin: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1DA1F2',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 20,
  },
  section: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#1DA1F2',
    fontWeight: '600',
  },
  customKeywordSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  customKeywordTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  customKeywordDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
    lineHeight: 18,
  },
  customKeywordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customKeywordInput: {
    flex: 1,
    height: 48,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#1e293b',
    backgroundColor: '#f8fafc',
  },
  addButton: {
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginLeft: 12,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  disabledAddButton: {
    backgroundColor: '#e2e8f0',
    shadowOpacity: 0,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  disabledAddButtonText: {
    color: '#94a3b8',
  },
  categoriesContainer: {
    gap: 16,
  },
  categoryContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  categoryTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  categoryCount: {
    fontSize: 12,
    color: '#1DA1F2',
    fontWeight: '600',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 12,
  },
  expandIcon: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: 'bold',
  },
  selectCategoryButton: {
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  selectCategoryText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '600',
  },
  categoryKeywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 20,
    gap: 8,
  },
  keywordChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
  },
  selectedKeywordChip: {
    backgroundColor: '#1DA1F2',
    borderColor: '#1DA1F2',
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  keywordText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  selectedKeywordText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  saveContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  saveButton: {
    backgroundColor: '#1DA1F2',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#1DA1F2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  disabledSaveButton: {
    backgroundColor: '#e2e8f0',
    shadowOpacity: 0,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  disabledSaveButtonText: {
    color: '#94a3b8',
  },
});

export default Preferences;