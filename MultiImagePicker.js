import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  Button,
  TouchableOpacity,
  Image,
  FlatList,
  TextInput,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'; // Import SafeAreaView
import AsyncStorage from '@react-native-async-storage/async-storage';

const images = [
  { id: 'apple', src: require('./images/apple.png'), value: 10 },
  { id: 'grap', src: require('./images/grap.png'), value: 20 },
  { id: 'kiwi', src: require('./images/kiwi.png'), value: 30 },
  { id: 'pineapple', src: require('./images/pineApple.png'), value: 40 },
];

export default function MultiImagePicker({ userEmail, lastOrder, onLogout }) {
  const [selectedItems, setSelectedItems] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [pendingOrder, setPendingOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLastOrderPrompt, setShowLastOrderPrompt] = useState(false);
  const [viewingLastOrder, setViewingLastOrder] = useState(false);
  const [lastOrderData, setLastOrderData] = useState(lastOrder);

  useEffect(() => {
    if (lastOrder && lastOrder.items && lastOrder.items.length > 0) {
      setShowLastOrderPrompt(true);
    }
  }, [lastOrder]);

  const toggleSelect = (id) => {
    if (selectedItems.includes(id)) {
      setSelectedItems(selectedItems.filter((item) => item !== id));
      const newQuantities = { ...quantities };
      delete newQuantities[id];
      setQuantities(newQuantities);
    } else {
      setSelectedItems([...selectedItems, id]);
      setQuantities({ ...quantities, [id]: 1 });
    }
  };

  const changeQuantity = (id, qty) => {
    const n = parseInt(qty, 10);
    if (!n || n < 1) return;
    setQuantities({ ...quantities, [id]: n });
  };

  const calculateTotal = () => {
    let total = 0;
    selectedItems.forEach((id) => {
      const item = images.find((img) => img.id === id);
      const qty = quantities[id] || 0;
      total += (item.value || 0) * qty;
    });
    return total;
  };

  const submitOrder = () => {
    if (selectedItems.length === 0) {
      Alert.alert('No Items Selected', 'Please select at least one item.');
      return;
    }

    const items = selectedItems.map((id) => {
      const item = images.find((img) => img.id === id);
      const qty = quantities[id] || 1;
      return {
        itemname: id,
        quantity: qty,
        prices: item.value,
        subtotal: item.value * qty,
      };
    });

    const totalAmount = items.reduce((sum, i) => sum + i.subtotal, 0);

    setPendingOrder({
      email: userEmail,
      items,
      totalAmount,
      createdDate: new Date(),
    });
  };

  const confirmOrder = async () => {
    if (!pendingOrder) return;

    setIsSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'You must be logged in to submit orders.');
        setIsSubmitting(false);
        return;
      }

      const response = await fetch('http://192.168.0.173:5000/api/purchaseorders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(pendingOrder),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to submit order');
      }

      Alert.alert('Success', 'Order submitted successfully!');
      setSelectedItems([]);
      setQuantities({});
      setPendingOrder(null);
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to submit order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLastOrderYes = () => {
    setViewingLastOrder(true);
    setShowLastOrderPrompt(false);
    setLastOrderData(lastOrder);
  };

  const handleLastOrderNo = () => {
    setViewingLastOrder(false);
    setShowLastOrderPrompt(false);
  };

  const reorderLastOrder = () => {
    if (!lastOrderData || !lastOrderData.items) return;

    const selectedIds = [];
    const newQuantities = {};

    lastOrderData.items.forEach((item) => {
      selectedIds.push(item.itemname);
      newQuantities[item.itemname] = item.quantity;
    });

    setSelectedItems(selectedIds);
    setQuantities(newQuantities);
    setViewingLastOrder(false);
  };

  // rest of your existing handlers...

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={styles.container}>
        {/* Logout button */}
        <Button title="Logout" onPress={onLogout} color="red" />

        {/* Last order prompt */}
        {showLastOrderPrompt && (
          <View style={styles.promptContainer}>
            <Text style={styles.header}>View your last order before making a new one?</Text>
            <View style={styles.row}>
              <Button title="Yes" onPress={handleLastOrderYes} />
              <Button title="No" onPress={handleLastOrderNo} color="red" />
            </View>
          </View>
        )}

        {/* Viewing last order */}
        {viewingLastOrder && lastOrderData && (
          <View style={styles.orderCard}>
            <Text style={styles.header}>Last Order</Text>
            {lastOrderData.items.map((item, idx) => (
              <Text key={idx}>
                {item.itemname} x {item.quantity} — {item.subtotal.toFixed(2)} €
              </Text>
            ))}
            <Text style={{ fontWeight: 'bold', marginTop: 10 }}>
              Total: {lastOrderData.totalAmount.toFixed(2)} €
            </Text>
            <Text style={{ fontStyle: 'italic' }}>
              Order Date: {new Date(lastOrderData.createdDate).toLocaleString()}
            </Text>
            <View style={[styles.row, { marginTop: 10 }]}>
              <Button title="Start New Order" onPress={() => setViewingLastOrder(false)} />
              <Button title="Reorder This" onPress={reorderLastOrder} color="green" />
            </View>
          </View>
        )}

        {/* Main content and FlatList */}
        {!showLastOrderPrompt && !viewingLastOrder && (
          <>
            <Text style={styles.header}>Select Fruits to Order</Text>
            <FlatList
              data={images}
              keyExtractor={(item) => item.id}
              numColumns={2}
              contentContainerStyle={{ paddingBottom: 150 }}
              renderItem={({ item }) => {
                const selected = selectedItems.includes(item.id);
                return (
                  <TouchableOpacity
                    style={[styles.imageContainer, selected && styles.selectedImageContainer]}
                    onPress={() => toggleSelect(item.id)}
                  >
                    <Image source={item.src} style={styles.image} />
                    <Text>{item.id.charAt(0).toUpperCase() + item.id.slice(1)}</Text>
                    <Text>Price: {item.value} €</Text>
                    {selected && (
                      <TextInput
                        keyboardType="numeric"
                        value={quantities[item.id]?.toString() || '1'}
                        onChangeText={(text) => changeQuantity(item.id, text)}
                        style={styles.quantityInput}
                      />
                    )}
                  </TouchableOpacity>
                );
              }}
            />

            <Button
              title="Review Order"
              onPress={submitOrder}
              disabled={selectedItems.length === 0}
              color={selectedItems.length === 0 ? 'gray' : 'blue'}
            />

            {pendingOrder && (
              <View style={styles.orderSummary}>
                <Text style={styles.header}>Order Summary</Text>
                {pendingOrder.items.map((item, idx) => (
                  <Text key={idx}>
                    {item.itemname} x {item.quantity} — {item.subtotal.toFixed(2)} €
                  </Text>
                ))}
                <Text style={{ fontWeight: 'bold', marginTop: 10 }}>
                  Total: {pendingOrder.totalAmount.toFixed(2)} €
                </Text>
                <Button
                  title={isSubmitting ? 'Submitting...' : 'Confirm Order'}
                  onPress={confirmOrder}
                  disabled={isSubmitting}
                  color="green"
                />
                <Button
                  title="Cancel"
                  onPress={() => setPendingOrder(null)}
                  disabled={isSubmitting}
                  color="red"
                />
              </View>
            )}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 15,
    flex: 1,
  },
  promptContainer: {
    backgroundColor: '#eee',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  header: {
    fontSize: 22,
    marginBottom: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  orderCard: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  imageContainer: {
    flex: 1,
    padding: 10,
    margin: 5,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    alignItems: 'center',
  },
  selectedImageContainer: {
    borderColor: 'blue',
    borderWidth: 2,
  },
  image: {
    width: 100,
    height: 100,
    resizeMode: 'contain',
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    width: 50,
    height: 40,
    marginTop: 5,
    textAlign: 'center',
    borderRadius: 4,
  },
  orderSummary: {
    marginTop: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 8,
  },
});

