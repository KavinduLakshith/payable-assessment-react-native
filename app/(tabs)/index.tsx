import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, TextInput as RNTextInput, ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  FAB,
  Modal,
  Portal,
  Surface,
  Text,
  useTheme
} from 'react-native-paper';

interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: Date;
}

const categories = ['Food', 'Travel', 'Shopping', 'Other'];

export default function ExpenseTrackerScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [modalVisible, setModalVisible] = useState(false);
  const theme = useTheme();
  const [titleInputValue, setTitleInputValue] = useState('');
  const [amountInputValue, setAmountInputValue] = useState('');
  const titleInputRef = useRef<RNTextInput>(null);
  const amountInputRef = useRef<RNTextInput>(null);
  const [inputKey, setInputKey] = useState(0);

  // Sync the input values with the main state
  useEffect(() => {
    setTitleInputValue(title);
  }, [title]);

  useEffect(() => {
    setAmountInputValue(amount);
  }, [amount]);

  // Load expenses from storage on app start
  useEffect(() => {
    loadExpenses();
  }, []);

  // Save expenses to storage whenever expenses change
  useEffect(() => {
    saveExpenses();
  }, [expenses]);

  const loadExpenses = async () => {
    try {
      const storedExpenses = await AsyncStorage.getItem('expenses');
      if (storedExpenses) {
        const parsedExpenses = JSON.parse(storedExpenses).map((expense: any) => ({
          ...expense,
          date: new Date(expense.date)
        }));
        setExpenses(parsedExpenses);
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const saveExpenses = async () => {
    try {
      await AsyncStorage.setItem('expenses', JSON.stringify(expenses));
    } catch (error) {
      console.error('Error saving expenses:', error);
    }
  };

  const resetInputs = () => {
    setInputKey(prev => prev + 1);
    setTitle('');
    setAmount('');
  };

  const addExpense = () => {
    if (!title.trim() || !amount.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    const newExpense: Expense = {
      id: Date.now().toString(),
      title: title.trim(),
      amount: numAmount,
      category,
      date: new Date()
    };

    setExpenses([newExpense, ...expenses]);
    setTitle('');
    setAmount('');
    setTitleInputValue('');
    setAmountInputValue('');
    setCategory('Food');
    setModalVisible(false);
  };

  const deleteExpense = (id: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => setExpenses(expenses.filter(expense => expense.id !== id))
        }
      ]
    );
  };

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Food': return '#FF6B6B';
      case 'Travel': return '#4ECDC4';
      case 'Shopping': return '#45B7D1';
      case 'Other': return '#96CEB4';
      default: return '#DDA0DD';
    }
  };

  const handleTitleChange = (text: string) => {
    // Only allow letters, spaces, dots, and forward slashes
    const filteredText = text.replace(/[^a-zA-Z0-9\s.\/\-]/g, '');
    setTitleInputValue(filteredText);
    setTitle(filteredText);
  };

  const handleAmountChange = (text: string) => {
    setAmountInputValue(text);
    setAmount(text);
  };

  return (
    <View style={styles.container}>
      {/* Header with Total */}
      <Surface style={styles.header} elevation={2}>
        <Text variant="headlineMedium" style={styles.headerTitle}>
          Expense Tracker
        </Text>
        <Text variant="headlineSmall" style={styles.totalAmount}>
          Total: ${totalExpenses.toFixed(2)}
        </Text>
      </Surface>

      {/* Expense List */}
      <ScrollView style={styles.expenseList} showsVerticalScrollIndicator={false}>
        {expenses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text variant="bodyLarge" style={styles.emptyText}>
              No expenses yet. Add your first expense!
            </Text>
          </View>
        ) : (
          expenses.map((expense) => (
            <Card key={expense.id} style={styles.expenseCard} mode="outlined">
              <Card.Content>
                <View style={styles.expenseHeader}>
                  <Text variant="titleMedium" style={styles.expenseTitle}>
                    {expense.title}
                  </Text>
                  <Text variant="titleLarge" style={styles.expenseAmount}>
                    ${expense.amount.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.expenseDetails}>
                  <Chip 
                    mode="outlined" 
                    style={[styles.categoryChip, { borderColor: getCategoryColor(expense.category) }]}
                    textStyle={{ color: getCategoryColor(expense.category) }}
                  >
                    {expense.category}
                  </Chip>
                  <Text variant="bodySmall" style={styles.dateText}>
                    {formatDate(expense.date)}
                  </Text>
                </View>
                <Button 
                  mode="text" 
                  onPress={() => deleteExpense(expense.id)}
                  textColor={theme.colors.error}
                  style={styles.deleteButton}
                >
                  Delete
                </Button>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>

      {/* Add Expense Modal */}
      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <Surface style={styles.modalContent} elevation={3}>
            <Text variant="headlineSmall" style={styles.modalTitle}>
              Add New Expense
            </Text>
            
            <View style={styles.inputContainer}>
              <Text variant="bodyMedium" style={styles.inputLabel}>Title</Text>
              <RNTextInput
                value={titleInputValue}
                onChangeText={handleTitleChange}
                style={styles.nativeInput}
                placeholder="Enter expense title"
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
                textContentType="none"
                autoComplete="off"
              />
              
            </View>
            
            <View style={styles.inputContainer}>
              <Text variant="bodyMedium" style={styles.inputLabel}>Amount</Text>
              <RNTextInput
                value={amountInputValue}
                onChangeText={handleAmountChange}
                style={styles.nativeInput}
                placeholder="Enter amount"
                keyboardType="numeric"
                autoCorrect={false}
                spellCheck={false}
                textContentType="none"
                autoComplete="off"
              />
            </View>
            
            <View style={styles.categoryContainer}>
              {categories.map((cat) => (
                <Chip
                  key={cat}
                  selected={category === cat}
                  onPress={() => setCategory(cat)}
                  mode={category === cat ? "flat" : "outlined"}
                  style={styles.categoryOption}
                >
                  {cat}
                </Chip>
              ))}
            </View>
            
            <View style={styles.modalButtons}>
              <Button 
                mode="outlined" 
                onPress={() => setModalVisible(false)}
                style={styles.modalButton}
              >
                Cancel
              </Button>
              <Button 
                mode="contained" 
                onPress={addExpense}
                style={styles.modalButton}
              >
                Add Expense
              </Button>
            </View>
          </Surface>
        </Modal>
      </Portal>

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    margin: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  headerTitle: {
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: 'bold',
  },
  totalAmount: {
    textAlign: 'center',
    color: '#2196F3',
    fontWeight: 'bold',
  },
  expenseList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
  },
  expenseCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  expenseTitle: {
    flex: 1,
    fontWeight: 'bold',
  },
  expenseAmount: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  expenseDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryChip: {
    borderRadius: 16,
  },
  dateText: {
    color: '#666',
    fontSize: 12,
  },
  deleteButton: {
    alignSelf: 'flex-end',
  },
  modal: {
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: 'bold',
  },
  input: {
    marginBottom: 16,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryOption: {
    marginRight: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    marginBottom: 8,
    fontWeight: 'bold',
  },
  nativeInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
});
