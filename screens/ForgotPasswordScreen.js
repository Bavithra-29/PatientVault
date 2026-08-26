import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  Alert
} from "react-native";
import axios from "axios";

export default function ForgotPasswordScreen({ visible, onClose }) {
  const [step, setStep] = useState(1);
  const [phoneNo, setPhoneNo] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [tempToken, setTempToken] = useState("");

  //const API_URL = "http://192.168.29.197:2923";
  const API_URL = "http://172.25.125.3:2923";
  //const API_URL = "http://10.15.230.3:2923";

  // Reset form when modal closes
  const handleClose = () => {
    setStep(1);
    setPhoneNo("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setTempToken("");
    onClose();
  };

  // Step 1: Send OTP
  const sendOTP = async () => {
    if (!phoneNo || phoneNo.length < 10) {
      Alert.alert("Error", "Enter valid phone number");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/forgot-password/send-otp`, { phoneNo });
      if (res.data.status === "success") {
        Alert.alert("Success", "OTP sent successfully");
        setStep(2);
      } else {
        Alert.alert("Error", res.data.message);
      }
    } catch (err) {
      Alert.alert("Error", "Server not reachable");
    }
    setLoading(false);
  };

  // Step 2: Verify OTP
  const verifyOTP = async () => {
    if (!otp || otp.length < 6) {
      Alert.alert("Error", "Enter valid OTP");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/forgot-password/verify-otp`, { phoneNo, otp });
      if (res.data.status === "success") {
        setTempToken(res.data.tempToken);
        setStep(3);
      } else {
        Alert.alert("Error", res.data.message);
      }
    } catch (err) {
      Alert.alert("Error", "Verification failed");
    }
    setLoading(false);
  };

  // Step 3: Reset Password
  const resetPassword = async () => {
    if (!newPassword || newPassword.length < 4) {
      Alert.alert("Error", "Password must be at least 4 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/forgot-password/reset`, {
        phoneNo, newPassword, tempToken
      });
      if (res.data.status === "success") {
        Alert.alert("Success", "Password reset successful! Please login.");
        handleClose();
      } else {
        Alert.alert("Error", res.data.message);
      }
    } catch (err) {
      Alert.alert("Error", "Reset failed");
    }
    setLoading(false);
  };

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Forgot Password</Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Body */}
          <View style={styles.modalBody}>
            {/* Step 1: Phone Number */}
            {step === 1 && (
              <View>
                <Text style={styles.label}>Enter Phone Number</Text>
                <Text style={styles.subLabel}>We'll send OTP to verify</Text>
                
                <TextInput
                  placeholder="Registered Phone Number"
                  style={styles.input}
                  value={phoneNo}
                  onChangeText={setPhoneNo}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
                
                <TouchableOpacity style={styles.button} onPress={sendOTP} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send OTP</Text>}
                </TouchableOpacity>
              </View>
            )}

            {/* Step 2: OTP Verification */}
            {step === 2 && (
              <View>
                <Text style={styles.label}>Enter OTP</Text>
                <Text style={styles.subLabel}>Sent to {phoneNo}</Text>
                
                <TextInput
                  placeholder="6-digit OTP"
                  style={styles.input}
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                />
                
                <TouchableOpacity style={styles.button} onPress={verifyOTP} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify OTP</Text>}
                </TouchableOpacity>
                
                <TouchableOpacity onPress={sendOTP} style={styles.resendLink}>
                  <Text style={styles.resendText}>Resend OTP</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Step 3: Reset Password */}
            {step === 3 && (
              <View>
                <Text style={styles.label}>Reset Password</Text>
                
                <TextInput
                  placeholder="New Password"
                  secureTextEntry={true}
                  style={styles.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                
                <TextInput
                  placeholder="Confirm Password"
                  secureTextEntry={true}
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                
                <TouchableOpacity style={styles.button} onPress={resetPassword} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Reset Password</Text>}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2b78c5',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  closeText: {
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
    textAlign: 'center',
  },
  subLabel: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 48,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 14,
    marginBottom: 15,
  },
  button: {
    width: '100%',
    backgroundColor: '#2b78c5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  resendLink: {
    alignItems: 'center',
    marginTop: 15,
  },
  resendText: {
    color: '#2b78c5',
    fontSize: 14,
  },
});