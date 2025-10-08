import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Import screens (we'll create these next)
import WelcomeScreen from '../screens/WelcomeScreen';
import UserLoginScreen from '../screens/UserLoginScreen';
import UserSignupScreen from '../screens/UserSignupScreen';
import LawyerLoginScreen from '../screens/LawyerLoginScreen';
import LawyerSignupScreen from '../screens/LawyerSignupScreen';
import UserDashboardScreen from '../screens/UserDashboardScreen';
import CreateCaseScreen from '../screens/CreateCaseScreen';
import {
  LawyerDashboardScreen,
  UserCasesScreen,
} from '../screens/PlaceholderScreens';
import AvailabilityManagementScreen from '../screens/AvailabilityManagementScreen';
import LawyerProfileManagementScreen from '../screens/LawyerProfileManagementScreen';
import LawyerCasesManagementScreen from '../screens/LawyerCasesManagementScreen';
import LawyerDetailsScreen from '../screens/LawyerDetailsScreen';
import CaseCreationScreen from '../screens/CaseCreationScreen';
import CaseDetailsScreen from '../screens/CaseDetailsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// User Tab Navigator
function UserTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Dashboard') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'My Cases') {
            iconName = focused ? 'briefcase' : 'briefcase-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#4a6580',
        tabBarInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: '#4a6580',
        },
        headerTintColor: 'white',
        headerTitleAlign: 'center',
      })}
    >
      <Tab.Screen name="Dashboard" component={UserDashboardScreen} />
      <Tab.Screen name="My Cases" component={UserCasesScreen} />
    </Tab.Navigator>
  );
}

// Lawyer Tab Navigator
function LawyerTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Dashboard') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Cases') {
            iconName = focused ? 'briefcase' : 'briefcase-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          } else if (route.name === 'Availability') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#4a6580',
        tabBarInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: '#4a6580',
        },
        headerTintColor: 'white',
        headerTitleAlign: 'center',
      })}
    >
      <Tab.Screen name="Dashboard" component={LawyerDashboardScreen} />
      <Tab.Screen name="Cases" component={LawyerCasesManagementScreen} />
      <Tab.Screen name="Profile" component={LawyerProfileManagementScreen} />
      <Tab.Screen name="Availability" component={AvailabilityManagementScreen} />
    </Tab.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Welcome"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#4a6580',
          },
          headerTintColor: 'white',
          headerTitleAlign: 'center',
        }}
      >
        {/* Auth Screens */}
        <Stack.Screen 
          name="Welcome" 
          component={WelcomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="UserLogin" 
          component={UserLoginScreen}
          options={{ title: 'Client Login' }}
        />
        <Stack.Screen 
          name="UserSignup" 
          component={UserSignupScreen}
          options={{ title: 'Client Signup' }}
        />
        <Stack.Screen 
          name="LawyerLogin" 
          component={LawyerLoginScreen}
          options={{ title: 'Lawyer Login' }}
        />
        <Stack.Screen 
          name="LawyerSignup" 
          component={LawyerSignupScreen}
          options={{ title: 'Lawyer Signup' }}
        />
        
        {/* Main App Screens */}
        <Stack.Screen 
          name="UserTabs" 
          component={UserTabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="LawyerTabs" 
          component={LawyerTabNavigator}
          options={{ headerShown: false }}
        />
        
        {/* Modal/Detail Screens */}
        <Stack.Screen 
          name="LawyerDetails" 
          component={LawyerDetailsScreen}
          options={{ title: 'Lawyer Details' }}
        />
        <Stack.Screen
          name="CreateCase"
          component={CreateCaseScreen}
          options={{ title: 'Create Case' }}
        />
        <Stack.Screen
          name="CaseCreation"
          component={CaseCreationScreen}
          options={{ title: 'New Case' }}
        />
        <Stack.Screen
          name="CaseDetails"
          component={CaseDetailsScreen}
          options={{ title: 'Case Details' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
