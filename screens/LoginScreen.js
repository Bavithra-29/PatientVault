import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Modal
} from "react-native";
import { useState, useEffect } from "react";
import axios from "axios";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ForgotPasswordScreen from "./ForgotPasswordScreen";  // ✅ ADD THIS

export default function LoginScreen({ onLogin }) {

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  
  const [showForgotModal, setShowForgotModal] = useState(false);  // ✅ ADD THIS

  //const API_URL = "http://192.168.29.197:2923/login";
  const API_URL = "http://172.25.125.3:2923/login";
  //const API_URL = "http://10.15.230.3:2923";
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const rememberValue = await AsyncStorage.getItem("rememberMe");
      const savedUser = await AsyncStorage.getItem("savedUserId");
      const savedPassword = await AsyncStorage.getItem("savedPassword");

      if (rememberValue !== null) {
        const parsed = JSON.parse(rememberValue);
        setRemember(parsed);

        if (parsed) {
          if (savedUser) setUserId(savedUser);
          if (savedPassword) setPassword(savedPassword);
        }
      }
    } catch (err) {
      console.log(err);
    }
  };

  const toggleRemember = async () => {
    const newValue = !remember;
    setRemember(newValue);

    await AsyncStorage.setItem("rememberMe", JSON.stringify(newValue));

    if (!newValue) {
      await AsyncStorage.removeItem("savedUserId");
      await AsyncStorage.removeItem("savedPassword");
    }
  };

  const showSuccessPopupAndNavigate = (empId, empName) => {
    setEmployeeName(empName);
    setSuccessMessage(`Welcome ${empName}!`);
    setShowSuccessPopup(true);
    
    setTimeout(() => {
      setShowSuccessPopup(false);
      onLogin(empId);
    }, 3000);
  };

  const handleLogin = async () => {

    if (!userId || !password) {
      setErrorMsg("Enter User ID & Password");
      return;
    }

    setLoading(true);

    try {

      console.log("LOGIN REQUEST:", userId, password);

      const res = await axios.post(API_URL, {
        uid: userId,
        pwd: password
      });

      console.log("LOGIN RESPONSE:", JSON.stringify(res.data, null, 2));

      if (res.data && res.data.status === "success" && res.data.id) {

        setErrorMsg("");

        if (remember) {
          await AsyncStorage.setItem("savedUserId", userId);
          await AsyncStorage.setItem("savedPassword", password);
        }

        console.log("✅ LOGIN SUCCESS - Employee ID:", res.data.id);
        console.log("Employee Name:", res.data.name);
        
        showSuccessPopupAndNavigate(res.data.id, res.data.name || "User");

      } else {
        console.log("❌ Login failed - Response:", res.data);
        setErrorMsg(res.data?.error || "Invalid credentials");
      }

    } catch (err) {
      console.log("LOGIN ERROR:", err);
      setErrorMsg("Server not reachable");
    }

    setLoading(false);
  };

  return (

    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >

          <View style={styles.container}>

            <StatusBar backgroundColor="#2b78c5" barStyle="light-content" />

            <View style={styles.header}>
              <Text style={styles.headerText}>PatientVault</Text>
            </View>

            <View style={styles.centerContainer}>

              <Image
                source={require("../images/PatientVault.png")}
                style={styles.logo}
              />

              <Text style={styles.title}>Login</Text>

              <TextInput
                placeholder="User ID"
                style={styles.input}
                value={userId}
                onChangeText={setUserId}
                returnKeyType="next"
              />

              <View style={styles.inputRow}>
                <TextInput
                  placeholder="Password"
                  secureTextEntry={!showPassword}
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  returnKeyType="done"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color="#555"
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.row}>
                <TouchableOpacity onPress={toggleRemember} style={styles.checkboxContainer}>
                  <View style={[styles.checkbox, remember && styles.checkedBox]}>
                    {remember && <Ionicons name="checkmark" size={10} color="#fff" />}
                  </View>
                  <Text style={styles.rememberText}>Remember Me</Text>
                </TouchableOpacity>

                {/* ✅ CHANGE THIS LINE */}
                <TouchableOpacity onPress={() => setShowForgotModal(true)}>
                  <Text style={styles.forgot}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>

              {errorMsg !== "" && <Text style={styles.error}>{errorMsg}</Text>}

              <TouchableOpacity
                style={styles.button}
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Login</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Powered by</Text>
                <Image
                  source={require("../images/DBQuest_Logo.jpeg")}
                  style={styles.footerLogo}
                />
                <Text style={styles.footerText}>DbQuest Business Solutions</Text>
              </View>

            </View>
          </View>

        </ScrollView>
      </TouchableWithoutFeedback>

      {/* Success Popup Modal */}
      <Modal
        transparent={true}
        visible={showSuccessPopup}
        animationType="fade"
        onRequestClose={() => setShowSuccessPopup(false)}
      >
        <View style={styles.popupOverlay}>
          <View style={styles.popupContainer}>
            <View style={styles.popupIcon}>
              <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
            </View>
            <Text style={styles.popupTitle}>Login Successful!</Text>
            <Text style={styles.popupMessage}>{successMessage}</Text>
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar} />
            </View>
            <Text style={styles.popupTimer}>Redirecting in 3 seconds...</Text>
          </View>
        </View>
      </Modal>

      {/* ✅ ADD FORGOT PASSWORD MODAL */}
      <ForgotPasswordScreen 
        visible={showForgotModal} 
        onClose={() => setShowForgotModal(false)} 
      />

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#f2f2f2"
  },

  header: {
    backgroundColor: "#2b78c5",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20
  },

  headerText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold"
  },

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },

  logo: {
    width: 150,
    height: 130,
    resizeMode: "contain",
    marginBottom: 60
  },

  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20
  },

  input: {
    width: "85%",
    height: 50,
    backgroundColor: "#fff",
    borderRadius: 6,
    marginBottom: 15,
    paddingHorizontal: 15
  },

  inputRow: {
    width: "85%",
    height: 50,
    backgroundColor: "#fff",
    borderRadius: 6,
    marginBottom: 15,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center"
  },

  passwordInput: {
    flex: 1
  },

  row: {
    width: "85%",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15
  },

  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center"
  },

  checkbox: {
    width: 14,
    height: 14,
    borderWidth: 1,
    borderColor: "#2b78c5",
    marginRight: 6,
    justifyContent: "center",
    alignItems: "center"
  },

  checkedBox: {
    backgroundColor: "#2b78c5"
  },

  rememberText: {
    fontSize: 13
  },

  forgot: {
    color: "#2b78c5",
    fontSize: 13
  },

  error: {
    color: "red",
    marginBottom: 10
  },

  button: {
    width: "85%",
    backgroundColor: "#2b78c5",
    padding: 15,
    alignItems: "center",
    borderRadius: 6,
    marginTop: 10
  },

  buttonText: {
    color: "#fff",
    fontWeight: "bold"
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20
  },

  footerLogo: {
    width: 30,
    height: 20,
    marginHorizontal: 5
  },

  footerText: {
    fontSize: 12,
    color: "#555"
  },

  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  popupContainer: {
    width: '50%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  popupIcon: {
    marginBottom: 15,
  },
  popupTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2b78c5',
    marginBottom: 10,
  },
  popupMessage: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  progressBarContainer: {
    width: '100%',
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBar: {
    width: '100%',
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 2,
  },
  popupTimer: {
    fontSize: 12,
    color: '#999',
  },
});