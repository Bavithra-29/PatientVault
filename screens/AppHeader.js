import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator, ScrollView, Image, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import * as ImagePicker from 'expo-image-picker';

export default function AppHeader({ 
  title, 
  showBell = true, 
  showLogout = true, 
  onLogout, 
  userName = "User",
  employeeId = null,
  userRole = "Doctor"
}) {
  const [time, setTime] = useState("");
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [employeeDetails, setEmployeeDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [imageTimestamp, setImageTimestamp] = useState(Date.now());
  const [totalPatients, setTotalPatients] = useState(0);
  
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editGender, setEditGender] = useState("");
  
  const BASE_URL = "http://172.25.125.3:2923";
  //const BASE_URL = "http://192.168.29.197:2923";
   //const BASE_URL = "http://10.15.230.3:2923";

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning ☀️";
    else if (hour < 18) return "Good Afternoon 🌤️";
    else return "Good Evening 😊";
  };

  const updateTime = () => {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = monthNames[now.getMonth()];
    const y = now.getFullYear();
    let h = now.getHours();
    const min = String(now.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    setTime(`${d}/${m}/${y} ${h}:${min} ${ampm}`);
  };

  useEffect(() => {
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // ✅ Auto fetch profile on app load
  useEffect(() => {
    if (employeeId) {
      console.log("🔄 Auto-fetching profile on app load for employee:", employeeId);
      fetchEmployeeDetails();
    }
  }, [employeeId]);

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
  };

  const getInitial = (name) => {
    return name ? name.charAt(0).toUpperCase() : "U";
  };

  const getRoleName = (roleId, employeeName) => {
    if (employeeName === "Varna") {
      return "Doctor";
    }
    const roles = { 1: "Admin", 2: "Doctor", 3: "Nurse", 4: "Lab Technician", 5: "Receptionist" };
    return roles[roleId] || userRole;
  };

  const fetchEmployeeDetails = async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const [employeeRes, countRes] = await Promise.all([
        axios.get(`${BASE_URL}/employee/details/${employeeId}`),
        axios.get(`${BASE_URL}/patient/count`)
      ]);
      
      console.log("📸 Employee API Response:", employeeRes.data);
      console.log("📸 Patients Count:", countRes.data);
      
      if (employeeRes.data && employeeRes.data.status === "success") {
        let roleId = employeeRes.data.roleId;
        if (employeeRes.data.employeeName === "Varna") {
          roleId = 2;
        }
        
        const employeeData = {
          employeeId: employeeRes.data.employeeId,
          employeeName: employeeRes.data.employeeName,
          roleId: roleId,
          gender: employeeRes.data.gender,
          phoneNo: employeeRes.data.phoneNo,
          email: employeeRes.data.email,
          address: employeeRes.data.address || "Not available",
          dateOfBirth: employeeRes.data.dateOfBirth || "Not available",
          dateOfJoining: employeeRes.data.dateOfJoining || "Not available",
          profilePhoto: employeeRes.data.profilePhoto,
          totalPatients: countRes.data.count || 0
        };
        
        setEmployeeDetails(employeeData);
        setTotalPatients(countRes.data.count || 0);
        setImageTimestamp(Date.now());
        
        setEditName(employeeData.employeeName || "");
        setEditEmail(employeeData.email || "");
        setEditPhone(employeeData.phoneNo || "");
        setEditAddress(employeeData.address || "Not available");
        setEditGender(employeeData.gender || "");
      }
    } catch (error) {
      console.log("Error fetching employee details:", error);
    } finally {
      setLoading(false);
    }
  };

  const openProfileModal = () => {
    setProfileModalVisible(true);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant permission to access photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      uploadPhoto(result.assets[0].uri);
    }
  };

  const uploadPhoto = async (uri) => {
    setUploadingPhoto(true);
    const formData = new FormData();
    formData.append('employeeId', employeeId);
    formData.append('photo', {
      uri: uri,
      name: 'profile.jpg',
      type: 'image/jpeg',
    });

    try {
      const response = await axios.post(`${BASE_URL}/employee/upload-photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      if (response.data.status === 'success') {
        Alert.alert('Success', 'Profile photo updated');
        setImageTimestamp(Date.now());
        fetchEmployeeDetails();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUpdateProfile = async () => {
    setEditLoading(true);
    try {
      const response = await axios.put(`${BASE_URL}/employee/update`, {
        employeeId: employeeId,
        employeeName: editName,
        email: editEmail,
        phoneNo: editPhone,
        address: editAddress,
        gender: editGender
      });
      
      if (response.data.status === "success") {
        Alert.alert("✅ Success", "Profile updated successfully");
        setEditModalVisible(false);
        fetchEmployeeDetails();
      } else {
        Alert.alert("❌ Error", response.data.message || "Failed to update");
      }
    } catch (error) {
      Alert.alert("❌ Error", "Could not update profile");
    } finally {
      setEditLoading(false);
    }
  };

  const calculateExperience = (joiningDate) => {
    if (!joiningDate || joiningDate === "Not available") return 0;
    const join = new Date(joiningDate);
    const now = new Date();
    const years = now.getFullYear() - join.getFullYear();
    return years;
  };

  const formatDate = (dateString) => {
    if (!dateString || dateString === "Not available") return "Not available";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const getPhotoUrl = () => {
    if (employeeDetails?.profilePhoto) {
      return `${BASE_URL}${employeeDetails.profilePhoto}?t=${imageTimestamp}`;
    }
    return null;
  };

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.appName}>{title || "PatientVault"}</Text>
        <View style={styles.headerRight}>
          <Text style={styles.datetime}>{time}</Text>
          {showBell && (
            <TouchableOpacity onPress={() => setShowSummaryModal(true)} style={styles.bellIcon}>
              <Ionicons name="notifications-outline" size={22} color="#fff" />
            </TouchableOpacity>
          )}
          {showLogout && (
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <Ionicons name="log-out-outline" size={22} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.greetingContainer}>
        <Text style={styles.greeting}>
          {getGreeting()}, <Text style={styles.userName}>{userName}</Text>!
        </Text>
        <TouchableOpacity onPress={openProfileModal} style={styles.profileIcon}>
          {getPhotoUrl() ? (
            <Image source={{ uri: getPhotoUrl() }} style={styles.profileImage} />
          ) : (
            <View style={styles.profileCircle}>
              <Text style={styles.profileInitial}>{getInitial(userName)}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Summary Modal */}
      <Modal transparent={true} visible={showSummaryModal} animationType="fade" onRequestClose={() => setShowSummaryModal(false)}>
        <View style={styles.summaryModalOverlay}>
          <View style={styles.summaryModalContainer}>
            <View style={styles.summaryModalHeader}>
              <Text style={styles.summaryModalTitle}>Notifications</Text>
              <TouchableOpacity onPress={() => setShowSummaryModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.summaryModalContent}>
              <Text style={styles.summaryModalText}>No new notifications</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* Profile Modal */}
      <Modal animationType="slide" transparent={true} visible={profileModalVisible} onRequestClose={() => setProfileModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Employee Profile</Text>
              <TouchableOpacity onPress={() => setProfileModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2b78c5" />
                <Text style={styles.loadingText}>Loading profile...</Text>
              </View>
            ) : employeeDetails ? (
              <ScrollView style={styles.profileContent} showsVerticalScrollIndicator={false}>
                {/* Profile Avatar with Camera Icon Overlay */}
                <View style={styles.profileAvatarContainer}>
                  <View style={styles.profileAvatarWrapper}>
                    {getPhotoUrl() ? (
                      <Image source={{ uri: getPhotoUrl() }} style={styles.avatarImage} />
                    ) : (
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>{getInitial(employeeDetails.employeeName || userName)}</Text>
                      </View>
                    )}
                    <TouchableOpacity style={styles.cameraIconOverlay} onPress={pickImage} disabled={uploadingPhoto}>
                      {uploadingPhoto ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Ionicons name="camera" size={22} color="#fff" />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
                
                <Text style={styles.profileName}>{employeeDetails.employeeName || userName}</Text>
                <Text style={styles.profileRole}>{getRoleName(employeeDetails.roleId, employeeDetails.employeeName)}</Text>
                
                {/* Stats Cards */}
                <View style={styles.statsContainer}>
                  <View style={styles.statCard}>
                    <Ionicons name="people-outline" size={28} color="#2b78c5" />
                    <Text style={styles.statNumber}>{employeeDetails.totalPatients || 0}</Text>
                    <Text style={styles.statLabel}>Patients</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCard}>
                    <Ionicons name="calendar-outline" size={28} color="#2b78c5" />
                    <Text style={styles.statNumber}>{calculateExperience(employeeDetails.dateOfJoining)}</Text>
                    <Text style={styles.statLabel}>Years Exp</Text>
                  </View>
                </View>
                
                {/* Personal Information */}
                <View style={styles.infoSection}>
                  <Text style={styles.sectionTitle}>Personal Information</Text>
                  
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={20} color="#2b78c5" />
                    <Text style={styles.infoLabel}>Full Name:</Text>
                    <Text style={styles.infoValue}>{employeeDetails.employeeName}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={20} color="#2b78c5" />
                    <Text style={styles.infoLabel}>Email:</Text>
                    <Text style={styles.infoValue}>{employeeDetails.email || "Not available"}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={20} color="#2b78c5" />
                    <Text style={styles.infoLabel}>Phone:</Text>
                    <Text style={styles.infoValue}>{employeeDetails.phoneNo || "Not available"}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Ionicons name="transgender-outline" size={20} color="#2b78c5" />
                    <Text style={styles.infoLabel}>Gender:</Text>
                    <Text style={styles.infoValue}>{employeeDetails.gender === "M" ? "Male" : employeeDetails.gender === "F" ? "Female" : "Not specified"}</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={20} color="#2b78c5" />
                    <Text style={styles.infoLabel}>Location:</Text>
                    <Text style={styles.infoValue}>Udumalpet, Tamil Nadu</Text>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={20} color="#2b78c5" />
                    <Text style={styles.infoLabel}>Joined:</Text>
                    <Text style={styles.infoValue}>{formatDate(employeeDetails.dateOfJoining)}</Text>
                  </View>
                </View>
                
                {/* Edit Profile Button */}
                <TouchableOpacity style={styles.editProfileBtn} onPress={() => setEditModalVisible(true)}>
                  <Ionicons name="create-outline" size={20} color="#fff" />
                  <Text style={styles.editProfileBtnText}>Edit Profile</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Failed to load profile</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal animationType="slide" transparent={true} visible={editModalVisible} onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { width: '90%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.editContent}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput style={styles.inputField} value={editName} onChangeText={setEditName} placeholder="Enter name" />
              
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput style={styles.inputField} value={editEmail} onChangeText={setEditEmail} placeholder="Enter email" keyboardType="email-address" />
              
              <Text style={styles.inputLabel}>Phone</Text>
              <TextInput style={styles.inputField} value={editPhone} onChangeText={setEditPhone} placeholder="Enter phone number" keyboardType="phone-pad" />
              
              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.genderContainer}>
                <TouchableOpacity style={[styles.genderBtn, editGender === 'M' && styles.genderBtnActive]} onPress={() => setEditGender('M')}>
                  <Text style={[styles.genderText, editGender === 'M' && styles.genderTextActive]}>Male</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.genderBtn, editGender === 'F' && styles.genderBtnActive]} onPress={() => setEditGender('F')}>
                  <Text style={[styles.genderText, editGender === 'F' && styles.genderTextActive]}>Female</Text>
                </TouchableOpacity>
              </View>
              
              <Text style={styles.inputLabel}>Address</Text>
              <TextInput style={[styles.inputField, styles.textArea]} value={editAddress} onChangeText={setEditAddress} placeholder="Enter address" multiline />
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateProfile} disabled={editLoading}>
                {editLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#2b78c5",
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  appName: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  headerRight: { flexDirection: "row", alignItems: "center" },
  datetime: { color: "#fff", fontSize: 11, marginRight: 12 },
  bellIcon: { padding: 5, marginRight: 8 },
  logoutBtn: { padding: 5 },
  
  greetingContainer: {
    backgroundColor: "#2b78c5",
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: { color: "#fff", fontSize: 14, flex: 1 },
  userName: { fontWeight: "bold" },
  profileIcon: { padding: 2 },
  profileCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#fff", justifyContent: "center", alignItems: "center" },
  profileInitial: { fontSize: 16, fontWeight: "bold", color: "#2b78c5" },
  profileImage: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: "#fff" },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { width: '85%', maxHeight: '90%', backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#2b78c5' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  
  loadingContainer: { padding: 40, alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666' },
  
  profileContent: { padding: 20 },
  
  profileAvatarContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  profileAvatarWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
  },
  avatarImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#fff',
  },
  avatarCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#2b78c5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#fff',
  },
  cameraIconOverlay: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: '#2b78c5',
    borderRadius: 25,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  
  profileName: { fontSize: 22, fontWeight: 'bold', color: '#333', textAlign: 'center' },
  profileRole: { fontSize: 14, color: '#2b78c5', textAlign: 'center', marginTop: 4, marginBottom: 20 },
  
  statsContainer: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#f5f5f5', borderRadius: 12, padding: 15, marginBottom: 20 },
  statCard: { alignItems: 'center', flex: 1 },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: '#333', marginTop: 5 },
  statLabel: { fontSize: 12, color: '#666', marginTop: 2 },
  statDivider: { width: 1, height: 40, backgroundColor: '#ddd' },
  
  infoSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 15, paddingBottom: 5, borderBottomWidth: 1, borderBottomColor: '#eee' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' },
  infoLabel: { fontSize: 14, fontWeight: '500', color: '#666', width: 90, marginLeft: 8 },
  infoValue: { fontSize: 14, color: '#333', flex: 1 },
  
  editProfileBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2b78c5', padding: 14, borderRadius: 12, gap: 8, marginTop: 10 },
  editProfileBtnText: { color: '#fff', fontSize: 16, fontWeight: '500' },
  
  editContent: { padding: 20 },
  inputLabel: { fontSize: 14, fontWeight: '500', color: '#333', marginBottom: 5, marginTop: 10 },
  inputField: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 14, backgroundColor: '#f9f9f9' },
  textArea: { height: 80, textAlignVertical: 'top' },
  
  genderContainer: { flexDirection: 'row', gap: 12, marginTop: 5 },
  genderBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#2b78c5', alignItems: 'center' },
  genderBtnActive: { backgroundColor: '#2b78c5' },
  genderText: { color: '#2b78c5' },
  genderTextActive: { color: '#fff' },
  
  modalFooter: { flexDirection: 'row', padding: 16, borderTopWidth: 1, borderTopColor: '#eee', gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: '#ccc', alignItems: 'center' },
  cancelBtnText: { color: '#666', fontWeight: '500' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, backgroundColor: '#2b78c5', alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '500' },
  
  summaryModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  summaryModalContainer: { width: '80%', backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  summaryModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  summaryModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#2b78c5' },
  summaryModalContent: { alignItems: 'center', padding: 20 },
  summaryModalText: { fontSize: 14, color: '#666' },
  
  errorContainer: { padding: 40, alignItems: 'center' },
  errorText: { fontSize: 14, color: '#e74c3c' },
});