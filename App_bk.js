import React, { useState } from 'react';
import { View, TextInput, Button, Text, Alert, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MultiImagePicker from './MultiImagePicker'; // Adjust path if needed

const API_URL = 'http://192.168.0.173:5000/api'; // Replace with your server's IP

export default function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // NEW: extra fields for registration
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
const [showOrderPrompt, setShowOrderPrompt] = useState(false);
const [lastOrder, setLastOrder] = useState(null); // or appropriate structure

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
  };

 const handleAuth = async () => {
  const endpoint = isLogin ? '/login' : '/register';
  let body;

  if (isLogin) {
    body = { email, password };
  } else {
    body = {
      userFirstname: firstName,
      userLastname: lastName,
      email,
      password,
    };
  }

  try {
    const res = await fetch(API_URL + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || data.message || 'Something went wrong');

    if (isLogin) {
      // For login, store token and authenticate
      if (data.token) {
        await AsyncStorage.setItem('token', data.token);
      }
      setIsAuthenticated(true);
      setUserEmail(email); // or setUserEmail(data.email) if returned
      Alert.alert('Success', `Welcome ${data.email || email}`);
    } else {
      // For register, switch to login and clear fields, but do NOT authenticate yet
      setIsLogin(true);
      setEmail('');
      setPassword('');
      setFirstName('');
      setLastName('');
      Alert.alert('Success', 'Registration successful! Please log in.');
    }
  } catch (error) {
    Alert.alert('Error', error.message);
  }
};


  if (isAuthenticated) {
    return (
      <MultiImagePicker
        userEmail={userEmail}
        onLogout={async () => {
          setIsAuthenticated(false);
          setEmail('');
          setPassword('');
          setFirstName('');
          setLastName('');
          setUserEmail('');
          await AsyncStorage.removeItem('token');
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>{isLogin ? 'Login' : 'Register'}</Text>
      {/* Show First Name/Last Name only in Register mode */}
      {!isLogin && (
        <>
          <TextInput
            style={styles.input}
            placeholder="First Name"
            autoCapitalize="words"
            onChangeText={setFirstName}
            value={firstName}
          />
          <TextInput
            style={styles.input}
            placeholder="Last Name"
            autoCapitalize="words"
            onChangeText={setLastName}
            value={lastName}
          />
        </>
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        onChangeText={setEmail}
        value={email}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        onChangeText={setPassword}
        value={password}
      />
      <Button title={isLogin ? 'Login' : 'Register'} onPress={handleAuth} />
      <Text onPress={toggleMode} style={styles.toggleText}>
        {isLogin ? "Don't have an account? Register" : "Already registered? Login"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center' },
  header: { fontSize: 24, marginBottom: 20, textAlign: 'center' },
  input: {
    borderBottomWidth: 1,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  toggleText: {
    marginTop: 20,
    color: 'blue',
    textAlign: 'center',
  },
});
