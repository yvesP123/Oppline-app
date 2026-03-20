import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from './Screen/Login';
import Splash from './Screen/Splash';
import Preferences from './Screen/Preferences';
import Saved from './Screen/Saved';
import Dashboard from './Screen/Dashboard';

const Stack = createNativeStackNavigator();

const Navigation = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName='Splash'>
        <Stack.Screen 
          name="Splash" 
          component={Splash} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="Login" 
          component={Login} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="Dashboard" 
          component={Dashboard} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="Preferences" 
          component={Preferences} 
          options={{ headerShown: false }}
          />
          <Stack.Screen
          name='Saved'
          component={Saved}
          options={{headerShown:false}}/>
        
        
        
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default Navigation;
