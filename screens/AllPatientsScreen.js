import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert,
  StatusBar,
  ActivityIndicator,
  Platform,
  Modal,
  ScrollView,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import AppHeader from "./AppHeader";

export default function AllPatientsScreen({ onNavigate, onBack, username, employeeId }) {
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filterDate, setFilterDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [activeNav, setActiveNav] = useState("patients");
  
  // New Patient Registration States
  const [fabModalVisible, setFabModalVisible] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [newGender, setNewGender] = useState('M');
  const [newDob, setNewDob] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPincode, setNewPincode] = useState('');
  const [showDobPicker, setShowDobPicker] = useState(false);
  const [registering, setRegistering] = useState(false);
  
  // Photo states
  const [newPhoto, setNewPhoto] = useState(null);
  const [photoBase64, setPhotoBase64] = useState(null);

  //const BASE_URL = "http://192.168.29.197:2923";
  const BASE_URL = "http://172.25.125.3:2923";
  //const BASE_URL = "http://10.15.230.3:2923";

  useEffect(() => {
    fetchAllPatients();
    requestPermissions();
  }, []);

  useEffect(() => {
    filterAndSortPatients();
  }, [patients, searchText, filterDate, sortBy, sortOrder]);

  // Request camera roll permissions
  const requestPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Sorry, we need camera roll permissions to upload photos!');
      }
    }
  };

  const fetchAllPatients = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/patient/all/list`);
      
      let patientsData = [];
      if (response.data && Array.isArray(response.data)) {
        patientsData = response.data;
      } else if (response.data && response.data.status === "success" && Array.isArray(response.data.data)) {
        patientsData = response.data.data;
      } else {
        patientsData = [];
      }
      
      setPatients(patientsData);
    } catch (error) {
      console.log("Error fetching patients:", error);
      Alert.alert("Error", "Failed to load patients");
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllPatients();
    setRefreshing(false);
  };

  const filterAndSortPatients = () => {
    let filtered = [...patients];

    if (searchText.trim()) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(patient => {
        return (
          (patient.patientName || patient.name)?.toLowerCase().includes(search) ||
          (patient.patientId || patient.id)?.toString().includes(search)
        );
      });
    }

    if (filterDate) {
      const selectedDateStr = formatDateForCompare(filterDate);
      filtered = filtered.filter(patient => {
        const regDateStr = formatDateForCompare(patient.registrationDate);
        return regDateStr === selectedDateStr;
      });
    }

    filtered.sort((a, b) => {
      let valA, valB;
      
      if (sortBy === "name") {
        valA = (a.patientName || a.name || "").toLowerCase();
        valB = (b.patientName || b.name || "").toLowerCase();
      } else if (sortBy === "id") {
        valA = (a.patientId || a.id || "");
        valB = (b.patientId || b.id || "");
      }
      
      if (sortOrder === "asc") {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });

    setFilteredPatients(filtered);
  };

  const formatDateForCompare = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    
    return `${day} ${month} ${year}`;
  };

  const formatDisplayDate = (date) => {
    if (!date) return "Filter";
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const getSortLabel = () => {
    return sortBy === "name" ? "Name" : "Patient ID";
  };

  const handlePatientPress = (patient) => {
    console.log("📱 Opening patient details from All Patients:");
    console.log("   PatientId:", patient.patientId);
    console.log("   AdmissionId:", patient.admissionId);
    console.log("   Patient Name:", patient.patientName);
    
    if (patient && patient.patientId) {
      onNavigate({ 
        patientId: patient.patientId,
        admissionId: patient.admissionId || patient.patientId,
        openTab: 'basic'
      });
    } else {
      Alert.alert("Error", "Patient information not found");
    }
  };

  const clearDateFilter = () => {
    setFilterDate(null);
  };

  const clearAllFilters = () => {
    setSearchText("");
    setFilterDate(null);
    setSortBy("name");
    setSortOrder("asc");
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFilterDate(selectedDate);
    }
  };

  // Image Picker Function using Expo ImagePicker
  const selectPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });
      
      if (!result.canceled) {
        const asset = result.assets[0];
        setNewPhoto(asset);
        setPhotoBase64(asset.base64);
        console.log('Photo selected:', asset.fileName || 'photo.jpg');
      }
    } catch (error) {
      console.log('ImagePicker Error:', error);
      Alert.alert('Error', 'Failed to select photo');
    }
  };

  // Reset Form
  const resetForm = () => {
    setNewPatientName('');
    setNewGender('M');
    setNewDob('');
    setNewPhone('');
    setNewAddress('');
    setNewCity('');
    setNewPincode('');
    setNewPhoto(null);
    setPhotoBase64(null);
  };

  // Handle Register Patient with Photo
  const handleRegisterPatient = async () => {
    if (!newPatientName || !newPhone || !newAddress || !newCity || !newPincode) {
      Alert.alert('Error', 'Please fill all required fields (Name, Phone, Address, City, Pincode)');
      return;
    }
    
    if (newPhone.length < 10 || newPhone.length > 15) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }
    
    if (newPincode.length < 6 || newPincode.length > 7) {
      Alert.alert('Error', 'Please enter a valid pincode (6-7 digits)');
      return;
    }
    
    setRegistering(true);
    
    try {
      const formData = new FormData();
      formData.append('patientName', newPatientName);
      formData.append('gender', newGender);
      formData.append('dob', newDob || '2000-01-01');
      formData.append('phoneNo', newPhone);
      formData.append('address', newAddress);
      formData.append('city', newCity);
      formData.append('pincode', newPincode);
      
      if (newPhoto) {
        const filename = newPhoto.fileName || `photo_${Date.now()}.jpg`;
        const mimeType = newPhoto.mimeType || 'image/jpeg';
        
        formData.append('photo', {
          uri: newPhoto.uri,
          type: mimeType,
          name: filename,
        });
      }
      
      const response = await axios.post(`${BASE_URL}/patient/register`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      if (response.data.status === 'success') {
        Alert.alert('✅ Success', `Patient registered successfully!\nPatient ID: ${response.data.patientId}`);
        setFabModalVisible(false);
        resetForm();
        fetchAllPatients();
      } else {
        Alert.alert('Error', response.data.message || 'Failed to register patient');
      }
    } catch (error) {
      console.log('Register error:', error);
      Alert.alert('Error', 'Could not connect to server');
    } finally {
      setRegistering(false);
    }
  };

  const TableHeader = () => (
    <View style={styles.tableHeader}>
      <Text style={[styles.headerText, styles.snoColumn]}>S.No</Text>
      <Text style={[styles.headerText, styles.patientIdColumn]}>Patient ID</Text>
      <Text style={[styles.headerText, styles.nameColumn]}>Patient Name</Text>
      <Text style={[styles.headerText, styles.mobileColumn]}>Mobile No</Text>
      <Text style={[styles.headerText, styles.dateColumn]}>Reg Date</Text>
    </View>
  );

  const TableRow = ({ item, index }) => (
    <TouchableOpacity 
      style={styles.tableRow}
      onPress={() => handlePatientPress(item)}
      activeOpacity={0.7}
    >
      <Text style={[styles.rowText, styles.snoColumn]}>{index + 1}</Text>
      <Text style={[styles.rowText, styles.patientIdColumn]}>{item.patientId || "N/A"}</Text>
      <Text style={[styles.rowText, styles.nameColumn, styles.nameText]}>{item.patientName || "N/A"}</Text>
      <Text style={[styles.rowText, styles.mobileColumn]}>{item.phoneNo || "N/A"}</Text>
      <Text style={[styles.rowText, styles.dateColumn]}>{formatDate(item.registrationDate)}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2b78c5" barStyle="light-content" />

      <AppHeader 
        title="PatientVault" 
        showBell={false} 
        showLogout={true} 
        onLogout={() => console.log("Logout Pressed")} 
        userName={username || "User"}
        employeeId={employeeId || username}
        userRole="Doctor"
      />

      <View style={styles.titleRow}>
        <Text style={styles.screenTitle}>Patient Details</Text>
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.filterContainer}>
          <TouchableOpacity 
            style={[styles.filterButton, filterDate && styles.activeFilterButton]}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar" size={18} color={filterDate ? "#fff" : "#2b78c5"} />
            <Text style={[styles.filterButtonText, filterDate && styles.activeFilterButtonText]}>
              {formatDisplayDate(filterDate)}
            </Text>
          </TouchableOpacity>
          
          {filterDate && (
            <TouchableOpacity 
              style={styles.filterClearIcon}
              onPress={clearDateFilter}
            >
              <Ionicons name="close-circle" size={18} color="#e74c3c" />
            </TouchableOpacity>
          )}

          {showDatePicker && (
            <DateTimePicker
              value={filterDate || new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onDateChange}
            />
          )}
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#777" />
          <TextInput
            placeholder="Search by name or ID..."
            placeholderTextColor="#999"
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText !== '' && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={18} color="#999" />
            </TouchableOpacity>
          )}
        </View>

        <View>
          <TouchableOpacity 
            style={styles.sortButton}
            onPress={() => setShowSortDropdown(!showSortDropdown)}
          >
            <Ionicons name="swap-vertical" size={18} color="#2b78c5" />
            <Text style={styles.sortButtonText}>{getSortLabel()}</Text>
            <Ionicons name={showSortDropdown ? "chevron-up" : "chevron-down"} size={16} color="#666" />
          </TouchableOpacity>

          {showSortDropdown && (
            <View style={styles.sortDropdown}>
              <TouchableOpacity
                style={styles.sortOption}
                onPress={() => {
                  if (sortBy === "name") {
                    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                  } else {
                    setSortBy("name");
                    setSortOrder("asc");
                  }
                  setShowSortDropdown(false);
                }}
              >
                <Text style={styles.sortOptionText}>Name</Text>
                {sortBy === "name" && (
                  <Text style={styles.sortOrderIndicator}>
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sortOption}
                onPress={() => {
                  if (sortBy === "id") {
                    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                  } else {
                    setSortBy("id");
                    setSortOrder("asc");
                  }
                  setShowSortDropdown(false);
                }}
              >
                <Text style={styles.sortOptionText}>Patient ID</Text>
                {sortBy === "id" && (
                  <Text style={styles.sortOrderIndicator}>
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {filteredPatients.length} {filteredPatients.length === 1 ? "Patient" : "Patients"} Found
        </Text>
        {(searchText !== '' || filterDate !== null || sortBy !== "name" || sortOrder !== "asc") && (
          <TouchableOpacity onPress={clearAllFilters}>
            <Text style={styles.clearAllText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tableContainer}>
        <TableHeader />
        
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#2b78c5" />
            <Text style={styles.loadingText}>Loading patients...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredPatients}
            renderItem={({ item, index }) => <TableRow item={item} index={index} />}
            keyExtractor={(item, index) => index.toString()}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            showsVerticalScrollIndicator={true}
            contentContainerStyle={styles.listContainer}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={60} color="#ccc" />
                <Text style={styles.emptyText}>No patients found</Text>
                <Text style={styles.emptySubText}>Try adjusting your search</Text>
              </View>
            }
          />
        )}
      </View>

      {/* FAB Button - Add New Patient */}
      {!fabModalVisible && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => setFabModalVisible(true)}
          activeOpacity={0.8}>
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}

      {/* New Patient Registration Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={fabModalVisible}
        onRequestClose={() => setFabModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Register New Patient</Text>
              <TouchableOpacity onPress={() => setFabModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter patient name"
                value={newPatientName}
                onChangeText={setNewPatientName}
              />
              
              <Text style={styles.inputLabel}>Gender *</Text>
              <View style={styles.genderContainer}>
                <TouchableOpacity
                  style={[styles.genderBtn, newGender === 'M' && styles.genderBtnActive]}
                  onPress={() => setNewGender('M')}>
                  <Text style={[styles.genderText, newGender === 'M' && styles.genderTextActive]}>Male</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.genderBtn, newGender === 'F' && styles.genderBtnActive]}
                  onPress={() => setNewGender('F')}>
                  <Text style={[styles.genderText, newGender === 'F' && styles.genderTextActive]}>Female</Text>
                </TouchableOpacity>
              </View>
              
              <Text style={styles.inputLabel}>Date of Birth</Text>
              <TouchableOpacity style={styles.dateButton} onPress={() => setShowDobPicker(true)}>
                <Text style={styles.dateButtonText}>{newDob || 'Select Date'}</Text>
                <Ionicons name="calendar" size={20} color="#2b78c5" />
              </TouchableOpacity>
              {showDobPicker && (
                <DateTimePicker
                  value={newDob ? new Date(newDob) : new Date()}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowDobPicker(false);
                    if (selectedDate) {
                      const formatted = selectedDate.toISOString().split('T')[0];
                      setNewDob(formatted);
                    }
                  }}
                />
              )}
              
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                value={newPhone}
                onChangeText={setNewPhone}
              />
              
              <Text style={styles.inputLabel}>Address *</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                placeholder="Enter address"
                multiline
                value={newAddress}
                onChangeText={setNewAddress}
              />
              
              <Text style={styles.inputLabel}>City *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter city"
                value={newCity}
                onChangeText={setNewCity}
              />
              
              <Text style={styles.inputLabel}>Pincode *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter pincode"
                keyboardType="numeric"
                value={newPincode}
                onChangeText={setNewPincode}
              />
              
              <Text style={styles.inputLabel}>Patient Photo (Optional)</Text>
              <TouchableOpacity style={styles.photoButton} onPress={selectPhoto}>
                <Ionicons name="camera" size={24} color="#2b78c5" />
                <Text style={styles.photoButtonText}>
                  {newPhoto ? 'Change Photo' : 'Select Photo'}
                </Text>
              </TouchableOpacity>
              
              {newPhoto && (
                <View style={styles.photoPreview}>
                  <Ionicons name="checkmark-circle" size={16} color="#4caf50" />
                  <Text style={styles.photoPreviewText}>
                    Photo selected: {newPhoto.fileName || 'image.jpg'}
                  </Text>
                </View>
              )}
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setFabModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveBtn, (!newPatientName || !newPhone || !newPincode) && styles.saveBtnDisabled]}
                onPress={handleRegisterPatient}
                disabled={!newPatientName || !newPhone || !newPincode || registering}>
                {registering ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Register</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ✅ Bottom Navigation - Order: Admission, Patients, Dashboard */}
 
     {/* ✅ Bottom Navigation - Order: Admission, Patients, Dashboard */}
<View style={styles.bottomNav}>
  {/* 1. Admission Button */}
  <TouchableOpacity 
    style={styles.navItem} 
    onPress={() => {
      setActiveNav("admission");
      onBack();
    }}>
    <Ionicons 
      name="home" 
      size={24} 
      color={activeNav === "admission" ? "#2b78c5" : "#777"} 
    />
    <Text style={[styles.navText, { color: activeNav === "admission" ? "#2b78c5" : "#777" }]}>
      Admission
    </Text>
  </TouchableOpacity>
  
  {/* 2. Patients Button */}
  <TouchableOpacity 
    style={styles.navItem} 
    onPress={() => {
      setActiveNav("patients");
    }}>
    <Ionicons 
      name="people" 
      size={24} 
      color={activeNav === "patients" ? "#2b78c5" : "#777"} 
    />
    <Text style={[styles.navText, { color: activeNav === "patients" ? "#2b78c5" : "#777" }]}>
      Patients
    </Text>
  </TouchableOpacity>
  
  {/* 3. Dashboard Button */}
  <TouchableOpacity 
    style={styles.navItem} 
    onPress={() => {
      onNavigate && onNavigate("dashboard");
    }}>
    <Ionicons 
      name="grid-outline" 
      size={24} 
      color="#777" 
    />
    <Text style={[styles.navText, { color: "#777" }]}>
      Dashboard
    </Text>
  </TouchableOpacity>
</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  titleRow: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
    textAlign: "left",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
    marginTop: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  filterContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  activeFilterButton: {
    backgroundColor: "#2b78c5",
    borderColor: "#2b78c5",
  },
  filterButtonText: {
    fontSize: 13,
    color: "#333",
    fontWeight: "500",
  },
  activeFilterButtonText: {
    color: "#fff",
  },
  filterClearIcon: {
    position: "absolute",
    right: -10,
    top: -10,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 2,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  searchInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13,
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  sortButtonText: {
    fontSize: 13,
    color: "#333",
    fontWeight: "500",
  },
  sortDropdown: {
    position: "absolute",
    top: 48,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
    width: 120,
  },
  sortOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
  },
  sortOptionText: {
    fontSize: 13,
    color: "#333",
  },
  sortOrderIndicator: {
    fontSize: 14,
    color: "#2b78c5",
    fontWeight: "bold",
  },
  countContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  countText: {
    fontSize: 13,
    color: "#666",
    fontWeight: "500",
  },
  clearAllText: {
    fontSize: 13,
    color: "#2b78c5",
    fontWeight: "500",
  },
  tableContainer: {
    flex: 1,
    backgroundColor: "#fff",
    margin: 10,
    marginBottom: 10,
    borderRadius: 12,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#2b78c5",
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  headerText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    backgroundColor: "#fff",
  },
  rowText: {
    fontSize: 12,
    color: "#333",
  },
  nameText: {
    fontWeight: "500",
    color: "#2b78c5",
  },
  snoColumn: {
    width: 45,
    textAlign: "center",
  },
  patientIdColumn: {
    width: 85,
    textAlign: "center",
  },
  nameColumn: {
    flex: 1,
    textAlign: "left",
    paddingLeft: 5,
  },
  mobileColumn: {
    width: 100,
    textAlign: "center",
  },
  dateColumn: {
    width: 85,
    textAlign: "center",
  },
  listContainer: {
    flexGrow: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 50,
  },
  loadingText: {
    marginTop: 10,
    color: "#666",
  },
  emptyContainer: {
    alignItems: "center",
    padding: 50,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 10,
  },
  emptySubText: {
    fontSize: 14,
    color: "#ccc",
    marginTop: 5,
  },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  navItem: {
    alignItems: "center",
  },
  navText: {
    fontSize: 12,
    marginTop: 3,
  },
  fab: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    backgroundColor: '#2b78c5',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    zIndex: 999,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    maxHeight: '85%',
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2b78c5',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalBody: {
    padding: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
    marginTop: 10,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  genderContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 5,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2b78c5',
    alignItems: 'center',
  },
  genderBtnActive: {
    backgroundColor: '#2b78c5',
  },
  genderText: {
    color: '#2b78c5',
  },
  genderTextActive: {
    color: '#fff',
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f9f9f9',
  },
  dateButtonText: {
    fontSize: 14,
    color: '#333',
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#2b78c5',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f0f7ff',
    marginTop: 5,
    marginBottom: 35,
  },
  photoButtonText: {
    fontSize: 14,
    color: '#2b78c5',
    fontWeight: '500',
  },
  photoPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
    marginBottom: 10,
    padding: 8,
    backgroundColor: '#e8f5e9',
    borderRadius: 5,
  },
  photoPreviewText: {
    fontSize: 12,
    color: '#2e7d32',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#666',
    fontWeight: '500',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2b78c5',
    alignItems: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: '#ccc',
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '500',
  },
});