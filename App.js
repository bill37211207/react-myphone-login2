import React, { useState } from 'react';
import { View, TextInput, Button, Text, Alert, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MultiImagePicker from './MultiImagePicker'; // Your RN component from previous step

const API_URL = 'http://192.168.0.173:5000/api';

export default function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [showOrderPrompt, setShowOrderPrompt] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
  };

  const handleAuth = async () => {
    const endpoint = isLogin ? '/login' : '/register';

    const body = isLogin
      ? { email, password }
      : { userFirstname: firstName, userLastname: lastName, email, password };

    try {
      const res = await fetch(API_URL + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || data.message || 'Something went wrong');
       
      if (isLogin) {
        if (data.token) {
          await AsyncStorage.setItem('token', data.token);
        }
         setUserEmail(email);
          setIsAuthenticated(true);   // <-- add this line
          setShowOrderPrompt(true);   // show prompt
          setEmail('');
          setPassword('');
          setFirstName('');
          setLastName('');
      } else {
        // After registration, switch to login mode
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

  // Fetch last order data from backend with stored token and email
  const fetchLastOrder_old1 = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) throw new Error('Authentication token not found');
      if (!userEmail) throw new Error('User email not found');

      const res = await fetch(`${API_URL}/GetpurchaseordersByuser?email=${encodeURIComponent(userEmail)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const orderData = await res.json();

      if (!res.ok) throw new Error(orderData.message || 'Failed to fetch last order');

      if (orderData && orderData.items && orderData.items.length > 0) {
        setLastOrder(orderData);
      } else {
        setLastOrder(null);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
      setLastOrder(null);
    }
  };
const fetchLastOrder_old2 = async () => {
  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) throw new Error('Authentication token not found');

    const res = await fetch(`${API_URL}/purchaseorders`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const text = await res.text();  // get raw response first

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Server did not return JSON: ${text}`);
    }

    if (!res.ok) throw new Error(data.message || 'Failed to fetch last order');

    if (data && data.length > 0) {
      // Assuming the latest order is the last item
      setLastOrder(data[data.length - 1]);
    } else {
      setLastOrder(null);
    }
  } catch (e) {
    Alert.alert('Error', e.message);
    setLastOrder(null);
  }
};
const fetchLastOrder = async () => {
  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) throw new Error('Authentication token not found');

    const res = await fetch(`${API_URL}/purchaseorders`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const text = await res.text();

    if (!res.ok) {
      let errorMsg = text;
      try {
        const errorData = JSON.parse(text);
        errorMsg = errorData.message || text;
      } catch {}
      throw new Error(errorMsg);
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Server did not return JSON: ${text}`);
    }

    if (Array.isArray(data) && data.length > 0) {
      // Pick latest order by createdDate (optional)
      const last = data.reduce((a, b) =>
        new Date(a.createdDate) > new Date(b.createdDate) ? a : b
      );
      setLastOrder(last);
    } else {
      setLastOrder(null);
    }
  } catch (e) {
    Alert.alert('Error', e.message);
    setLastOrder(null);
  }
};


  // Handle user choice from order prompt
  const handlePromptChoice = async (choice) => {
    setShowOrderPrompt(false);
    if (choice === 'yes') {
      await fetchLastOrder();
    } else {
      setLastOrder(null);
    }
    setIsAuthenticated(true);
  };

  if (isAuthenticated) {
    if (showOrderPrompt) {
      // Prompt user to view last order or not
      return (
        <View style={styles.container}>
          <Text style={styles.header}>Do you want to check your previous order?</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 20 }}>
            <Button title="Yes" onPress={() => handlePromptChoice('yes')} />
            <Button title="No" onPress={() => handlePromptChoice('no')} />
          </View>
        </View>
      );
    }

    // Show main app with MultiImagePicker, lastOrder passed as prop
    return (
      <MultiImagePicker
        userEmail={userEmail}
        lastOrder={lastOrder}
        onLogout={async () => {
          console.log('Logout clicked');
          Alert.alert('Logout clicked'); // debug confirmation
          setIsAuthenticated(false);
          setUserEmail('');
          setLastOrder(null);
          await AsyncStorage.removeItem('token');
        }}
      />
    );
  }

  // Default: show login or registration form
  return (
    <View style={styles.container}>
      <Text style={styles.header}>{isLogin ? 'Login' : 'Register'}</Text>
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
        {isLogin ? "Don't have an account? Register" : 'Already registered? Login'}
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
