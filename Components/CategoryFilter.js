import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Dimensions
} from 'react-native';

const { width } = Dimensions.get('window');

const OpportunityList = ({ opportunities }) => {
  // If there are no opportunities, show an empty state
  if (!opportunities || opportunities.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>No Opportunities Found</Text>
        <Text style={styles.emptyText}>
          We couldn't find any opportunities matching your criteria.
          Try adjusting your filters or check back later.
        </Text>
      </View>
    );
  }

  const renderOpportunityItem = ({ item }) => (
    <TouchableOpacity style={styles.opportunityCard}>
      <View style={styles.opportunityHeader}>
        <View style={styles.companyLogo}>
          <Text style={styles.companyLogoText}>{item.company.charAt(0)}</Text>
        </View>
        <View style={styles.opportunityDetails}>
          <Text style={styles.opportunityTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.companyName}>{item.company}</Text>
          <Text style={styles.opportunityLocation}>{item.location}</Text>
        </View>
      </View>
      <View style={styles.opportunityFooter}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.tagScrollView}
          contentContainerStyle={styles.tagContainer}
        >
          {item.tags.map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </ScrollView>
        <Text style={styles.deadline}>Deadline: {item.deadline}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <FlatList
      data={opportunities}
      renderItem={renderOpportunityItem}
      keyExtractor={(item) => item.id.toString()}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContainer}
    />
  );
};

const styles = StyleSheet.create({
  listContainer: {
    paddingBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#14171A',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#657786',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  opportunityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  opportunityHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  companyLogo: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#4A90E2', // Changed from #1DA1F2 to a softer blue
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  companyLogoText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  opportunityDetails: {
    flex: 1,
  },
  opportunityTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#14171A',
    marginBottom: 4,
  },
  companyName: {
    fontSize: 13,
    color: '#657786',
    marginBottom: 2,
  },
  opportunityLocation: {
    fontSize: 12,
    color: '#AAB8C2',
  },
  opportunityFooter: {
    marginTop: 6,
  },
  tagScrollView: {
    marginBottom: 6,
  },
  tagContainer: {
    flexDirection: 'row',
    paddingRight: 8,
    paddingBottom: 4,
  },
  tag: {
    backgroundColor: 'rgba(74, 144, 226, 0.12)', // Changed to match the new blue with lower opacity
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 8,
  },
  tagText: {
    fontSize: 12,
    color: '#4A90E2', // Changed from #1DA1F2 to match the new blue
  },
  deadline: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
  },
});

export default OpportunityList;