import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Animated, 
  Dimensions,
  LogBox,
  StatusBar
} from 'react-native';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { isAuthenticated } from '../utils/authUtils';

const { width, height } = Dimensions.get('window');

const Splash = () => {
  // Get navigation directly using the hook
  const navigation = useNavigation();

  const [navigationStatus, setNavigationStatus] = useState('Initializing');
  
  // Animation values
  const logoOpacity = new Animated.Value(0);
  const logoScale = new Animated.Value(0.3);
  const textOpacity = new Animated.Value(0);
  const pulseAnim = new Animated.Value(1);

  // Ignore specific warnings if needed
  LogBox.ignoreLogs(['Animated: `useNativeDriver`']);

  useEffect(() => {
    console.log('Splash screen mounted, navigation prop:', navigation ? 'available' : 'unavailable');
    
    // Initial animations
    Animated.sequence([
      // First show the logo
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
      ]),
      
      // Then show the text
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 800,
        delay: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Add continuous pulse animation to the logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Check if user is authenticated and navigate accordingly
    const checkAuth = async () => {
      try {
        const authenticated = await isAuthenticated();
        
        if (navigation) {
          // Navigate to the appropriate screen after a delay
          setTimeout(() => {
            setNavigationStatus('Attempting navigation');
            const targetScreen = authenticated ? 'Dashboard' : 'Login';
            console.log(`Navigating to ${targetScreen} screen`);
            
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: targetScreen }],
              })
            );
            setNavigationStatus('Navigation called');
          }, 3000);
        } else {
          console.error('Navigation prop is undefined');
          setNavigationStatus('Navigation prop missing');
        }
      } catch (error) {
        console.error('Authentication check error:', error);
        setNavigationStatus(`Error: ${error.message}`);
        
        // On error, navigate to Login as fallback
        setTimeout(() => {
          if (navigation) {
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              })
            );
          }
        }, 3000);
      }
    };
    
    checkAuth();

    return () => {
      console.log('Splash screen unmounting');
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      
      {/* Logo Container */}
      <View style={styles.logoContainer}>
        <Animated.View
          style={[
            styles.logoWrapper,
            {
              opacity: logoOpacity,
              transform: [
                { scale: logoScale },
                { scale: pulseAnim }
              ],
            },
          ]}
        >
          {/* Logo */}
          <View style={styles.logo}>
            <Text style={styles.logoText}>O</Text>
          </View>
        </Animated.View>
      </View>

      {/* Text Container */}
      <Animated.View style={[styles.textContainer, { opacity: textOpacity }]}>
        <Text style={styles.title}>OPPLINE</Text>
        <Text style={styles.subtitle}>AI Assistant</Text>
        <Text style={styles.tagline}>Your intelligent companion</Text>
      </Animated.View>

      {/* Footer */}
      <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
        <Text style={styles.footerText}>© 2025 Oppline Technologies</Text>
        {__DEV__ && <Text style={styles.debugText}>Status: {navigationStatus}</Text>}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: width,
    height: height,
    backgroundColor: '#1DA1F2',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoWrapper: {
    shadowColor: '#4A63FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
    elevation: 10,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#4A63FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  logoText: {
    fontSize: 70,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 22,
    color: '#CCCCFF',
    marginBottom: 10,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 16,
    color: '#8D8DBC',
    fontStyle: 'italic',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#6D6D9C',
  },
  debugText: {
    fontSize: 10,
    color: '#FF6347',
    marginTop: 4,
  },
});

export default Splash;