import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { logoutUser } from '../utils/authUtils';

const Sidebar = ({navigation}) => {
  // const navigation = useNavigation();

  const menuItems = [
    { 
      id: 'discover',
      title: 'Discover',
      icon: 'D',
      isActive: true,
      badge: 1
    },
    {
      id: 'preferences',
      title: 'Preferences',
      icon: 'P',
      isActive: false,
    },
    {
      id: 'saved',
      title: 'Saved & Alerts',
      icon: 'S',
      isActive: false,
      badge: 1
    },
    {
      id: 'agent',
      title: 'AI Apply Agent',
      icon: 'A',
      isActive: false,
    }
  ];

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      console.error('Logout error:', error);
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

  const renderMenuItem = (item) => {
    return (
      <TouchableOpacity 
        key={item.id} 
        style={[styles.menuItem, item.isActive && styles.activeMenuItem]}
        onPress={() => handleMenuItemPress(item)}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{item.icon}</Text>
          {item.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.menuItemText}>{item.title}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.sidebar}>
      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>O</Text>
        </View>
      </View>
      
      <ScrollView style={styles.menuContainer}>
        {menuItems.map(renderMenuItem)}
      </ScrollView>
      
      <View style={styles.planContainer}>
        <Text style={styles.planTitle}>Choose Your Plan</Text>
        <Text style={styles.planText}>
          Starter ($2.99/mo) or Premium ($4.99/mo) with AI Apply Agent access.
        </Text>
        <View style={styles.progressBar}>
          <View style={styles.progressIndicator} />
        </View>
      </View>
      
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 150,
    backgroundColor: '#ffffff',
    borderRightWidth: 1,
    borderRightColor: '#e1e8ed',
    paddingVertical: 20,
    paddingHorizontal: 10,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1DA1F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  menuContainer: {
    flex: 1,
    marginBottom: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  activeMenuItem: {
    backgroundColor: 'rgba(29, 161, 242, 0.1)',
  },
  iconContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#e1e8ed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    position: 'relative',
  },
  icon: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#657786',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#1DA1F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  menuItemText: {
    fontSize: 14,
    color: '#14171a',
  },
  planContainer: {
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
    paddingTop: 20,
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  planTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#14171a',
    marginBottom: 4,
  },
  planText: {
    fontSize: 10,
    color: '#657786',
    lineHeight: 14,
    marginBottom: 12,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e1e8ed',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressIndicator: {
    height: '100%',
    width: '30%',
    backgroundColor: '#1DA1F2',
    borderRadius: 2,
  },
  logoutButton: {
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
  },
  logoutText: {
    fontSize: 14,
    color: '#657786',
    fontWeight: '500',
  },
});

export default Sidebar;