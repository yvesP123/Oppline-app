import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  Alert,
  ActivityIndicator,
  TextInput,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { saveUserAuth } from '../utils/authUtils';

const { width, height } = Dimensions.get('window');

const Login = () => {
  const navigation = useNavigation();
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const buttonScale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.spring(buttonScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        delay: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [buttonScale, fadeAnim, logoScale, slideAnim]);

  const persistUserSession = async (session) => {
    const user = session?.user;

    if (!user) {
      throw new Error('No user returned from Supabase.');
    }

    const accessToken = session?.access_token || 'supabase_authenticated';
    const userInfo = {
      id: user.id,
      email: user.email || '',
      name: user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Oppline User',
      picture: user.user_metadata?.avatar_url || null,
    };

    await saveUserAuth(accessToken, userInfo);
    await AsyncStorage.setItem('userToken', accessToken);
    await AsyncStorage.setItem('userInfo', JSON.stringify(userInfo));
    await AsyncStorage.setItem('userEmail', userInfo.email);
    await AsyncStorage.setItem('userID', user.id);
  };

  const handleEmailAuth = async (mode) => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('Missing details', 'Enter your email and password to continue.');
      return;
    }

    setIsLoading(true);

    try {
      let result;

      if (mode === 'signup') {
        result = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
      } else {
        result = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
      }

      const { data, error } = result;

      if (error) {
        throw error;
      }

      if (data.session) {
        await persistUserSession(data.session);
        navigation.navigate('Dashboard');
        return;
      }

      if (mode === 'signup') {
        Alert.alert(
          'Check your email',
          'Supabase created the account. If email confirmation is enabled, confirm the email first, then sign in here.'
        );
      } else {
        Alert.alert('Sign in incomplete', 'No active session was returned. Please try again.');
      }
    } catch (error) {
      console.error('Email auth error:', error);
      Alert.alert('Authentication failed', error.message || 'Unable to continue with email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Use email sign in',
        'Google sign-in is disabled on web for local testing. Use the email and password fields below.'
      );
      return;
    }

    setIsLoading(true);
    let statusCodes;

    try {
      const googleSigninModule = require('@react-native-google-signin/google-signin');
      const { GoogleSignin } = googleSigninModule;
      statusCodes = googleSigninModule.statusCodes;

      await GoogleSignin.configure({
        webClientId: '164650240215-1d3lcahf5t99fh2vbbe54g044mq8llv6.apps.googleusercontent.com',
        offlineAccess: true,
      });

      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const userData = userInfo.data || userInfo;

      if (userData && userData.user) {
        await AsyncStorage.setItem('userInfo', JSON.stringify(userData.user));

        if (userData.idToken) {
          await AsyncStorage.setItem('userToken', userData.idToken);
          await AsyncStorage.setItem('userEmail', userData.user.email || '');
          await AsyncStorage.setItem('userID', userData.user.id || '');
          await saveUserAuth(userData.idToken, userData.user);
        } else if (userData.serverAuthCode) {
          await AsyncStorage.setItem('userToken', userData.serverAuthCode);
          await saveUserAuth(userData.serverAuthCode, userData.user);
        } else {
          await AsyncStorage.setItem('userToken', 'google_authenticated');
          await saveUserAuth('google_authenticated', userData.user);
        }

        navigation.navigate('Dashboard');
      } else {
        throw new Error('Invalid user data received');
      }
    } catch (error) {
      console.error('Google Sign-In Error:', error);

      let errorMessage = 'Unable to sign in with Google. Please try again.';

      if (error.code === statusCodes?.SIGN_IN_CANCELLED) {
        errorMessage = 'Sign in was cancelled.';
      } else if (error.code === statusCodes?.IN_PROGRESS) {
        errorMessage = 'Sign in is already in progress.';
      } else if (error.code === statusCodes?.PLAY_SERVICES_NOT_AVAILABLE) {
        errorMessage = 'Google Play Services is not available.';
      }

      Alert.alert('Sign In Failed', errorMessage, [{ text: 'OK' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }, { scale: logoScale }],
          },
        ]}
      >
        <View style={styles.logo}>
          <Text style={styles.logoText}>O</Text>
        </View>
        <Text style={styles.appName}>OPPLINE</Text>
        <Text style={styles.appSubtitle}>AI Assistant</Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.welcomeSection,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Text style={styles.welcomeTitle}>Welcome Back</Text>
        <Text style={styles.welcomeSubtitle}>
          Sign in with your Supabase email/password to keep testing on web
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.buttonContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: buttonScale }],
          },
        ]}
      >
        <View style={styles.formCard}>
          <Text style={styles.formLabel}>Email</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor="#7A8DA6"
            style={styles.input}
            value={email}
          />

          <Text style={styles.formLabel}>Password</Text>
          <TextInput
            autoCapitalize="none"
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor="#7A8DA6"
            secureTextEntry
            style={styles.input}
            value={password}
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => handleEmailAuth('signin')}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading && !isCreatingAccount ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Sign in with Email</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              setIsCreatingAccount(true);
              handleEmailAuth('signup').finally(() => setIsCreatingAccount(false));
            }}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading && isCreatingAccount ? (
              <ActivityIndicator size="small" color="#1DA1F2" />
            ) : (
              <Text style={styles.secondaryButtonText}>Create Test Account</Text>
            )}
          </TouchableOpacity>
        </View>

        {Platform.OS !== 'web' && (
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleLogin}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            <View style={styles.buttonContent}>
              <View style={styles.googleIcon}>
                <Text style={styles.googleIconText}>G</Text>
              </View>
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </View>
          </TouchableOpacity>
        )}
      </Animated.View>

      <Animated.View style={[styles.footer, { opacity: fadeAnim }]}>
        <Text style={styles.footerText}>
          For web testing, use a Supabase email/password account instead of Google login
        </Text>
        <Text style={styles.copyrightText}>© 2025 Oppline Technologies</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: height * 0.12,
    marginBottom: 40,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4A63FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#4A63FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 15,
    elevation: 8,
    marginBottom: 16,
  },
  logoText: {
    fontSize: 45,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 4,
  },
  appSubtitle: {
    fontSize: 16,
    color: '#CCCCFF',
    letterSpacing: 1,
  },
  welcomeSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#CCCCFF',
    textAlign: 'center',
    lineHeight: 24,
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
  },
  formCard: {
    width: '100%',
    backgroundColor: '#F4F8FC',
    borderRadius: 24,
    padding: 20,
    marginBottom: 18,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#22577A',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E4F0',
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#16324F',
    marginBottom: 16,
  },
  primaryButton: {
    width: '100%',
    height: 54,
    backgroundColor: '#0F6CBD',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#0F6CBD',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 12,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F6CBD',
  },
  googleButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4285F4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  googleIconText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#DDEBFF',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 8,
  },
  copyrightText: {
    fontSize: 11,
    color: '#C3D7F5',
  },
});

export default Login;
