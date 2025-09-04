import { Stack } from 'expo-router';
import React from 'react';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen 
        name="index" 
        options={{ 
          title: "Welcome",
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="profile-selector" 
        options={{ 
          title: "Select Profile",
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="parent-signin" 
        options={{ 
          title: "Parent Sign In",
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="parent-signup" 
        options={{ 
          title: "Parent Sign Up",
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="join-household" 
        options={{ 
          title: "Join Household",
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="add-edit-kid-profile" 
        options={{ 
          title: "Add Kid Profile",
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="household-settings" 
        options={{ 
          title: "Household Settings",
          headerShown: false 
        }} 
      />
    </Stack>
  );
}
