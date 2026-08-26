import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
  StatusBar,
  Modal,
  ActivityIndicator,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import AppHeader from "./AppHeader";

export default function EmployeeDashboardScreen({ username, onLogout, onNavigate, onUserNameChange }) {
  const [today, setToday] = useState(0);
  const [open, setOpen] = useState(0);
  const [inprogress, setInprogress] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [name, setName] = useState("User");
  const [searchText, setSearchText] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [showFilter, setShowFilter] = useState(false);
  const [patientList, setPatientList] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);
  const isFirstLoad = useRef(true);
  const isMounted = useRef(true);
  
  // New Admission Modal States
  const [fabModalVisible, setFabModalVisible] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [allPatients, setAllPatients] = useState([]);
  const [filteredPatientsList, setFilteredPatientsList] = useState([]);
  const [newComplaint, setNewComplaint] = useState('');
  const [newAdmissionType, setNewAdmissionType] = useState('O');
  const [creatingAdmission, setCreatingAdmission] = useState(false);
  
  // ✅ Using your current IP
  //const BASE_URL = "http://192.168.29.197:2923";
  const BASE_URL = "http://172.25.125.3:2923";
  //const BASE_URL = "http://10.15.230.3:2923";
  
  const API_URL = `${BASE_URL}/employeedashboard`;  
  const LIST_API_URL = `${BASE_URL}/patientlist`;

  const getStatusColor = (status) => {
    if (status === "O" || status === "Open") return "#2ecc71";
    if (status === "I" || status === "In Progress") return "#f39c12";
    if (status === "C" || status === "Closed") return "#e74c3c";
    return "#999";
  };

  const getStatusBgColor = (status) => {
    if (status === "O" || status === "Open") return "#c6f6e8";
    if (status === "I" || status === "In Progress") return "#fff3e0";
    if (status === "C" || status === "Closed") return "#f9e9e3";
    return "#f5f5f5";
  };

  const getStatusText = (status) => {
    if (status === "O") return "Open";
    if (status === "I") return "In Progress";
    if (status === "C") return "Closed";
    return status || "Unknown";
  };

  useEffect(() => {
    if (!username) {
      Alert.alert("Error", "Invalid user session");
      return;
    }
    fetchData();
    fetchPatientList();
    
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (username && !isFirstLoad.current && isMounted.current) {
      fetchPatientList();
    }
  }, [filterType]);

  useEffect(() => {
    const resetToDefault = () => {
      if (isMounted.current) {
        console.log("🔄 Dashboard mounted/reset - showing Open + InProgress only");
        isFirstLoad.current = true;
        setFilterType("All");
        setSearchText("");
        setTimeout(() => {
          if (isMounted.current) {
            fetchPatientList();
            fetchData();
          }
        }, 100);
      }
    };
    
    resetToDefault();
  }, []);
  
  const fetchData = async () => {
    try {
      const res = await axios.get(`${API_URL}?userId=${username}`);
      if (res.data && res.data.status === "success") {
        setToday(Number(res.data.todayPatients) || 0);
        setOpen(Number(res.data.open) || 0);
        setInprogress(Number(res.data.inprogress) || 0);
        
        if (res.data.name) {
          setName(res.data.name);
          if (onUserNameChange) {
            onUserNameChange(res.data.name);
          }
        }
      }
    } catch (err) {
      console.log("Dashboard API error:", err);
    }
  };

  const fetchPatientList = async () => {
    try {
      setLoading(true);
      let typeParam = "";
      
      if (filterType === "Open") {
        typeParam = "open";
      } else if (filterType === "InProgress") {
        typeParam = "inprogress";
      } else if (filterType === "Closed") {
        typeParam = "closed";
      } else if (filterType === "All") {
        if (isFirstLoad.current) {
          typeParam = "default";
          isFirstLoad.current = false;
        } else {
          typeParam = "all";
        }
      }

      console.log("📋 Fetching with typeParam:", typeParam);
      const res = await axios.get(`${LIST_API_URL}?userId=${username}&type=${typeParam}`);
      
      if (res.data.status === "success" && isMounted.current) {
        setPatientList(res.data.data || []);
        console.log("✅ Loaded patients:", res.data.data?.length);
      }
    } catch (err) {
      console.log("Patient list API error:", err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  // ✅ Fetch all patients for dropdown - FIXED with correct BASE_URL
  const fetchAllPatients = async () => {
    try {
      console.log("📋 Fetching all patients from:", `${BASE_URL}/patient/all/list`);
      const response = await axios.get(`${BASE_URL}/patient/all/list`);
      console.log("✅ Response received:", response.data?.length || 0, "patients");
      if (response.data && Array.isArray(response.data)) {
        setAllPatients(response.data);
        setFilteredPatientsList(response.data);
      } else {
        console.log("⚠️ No patients data or invalid format");
        setAllPatients([]);
        setFilteredPatientsList([]);
      }
    } catch (error) {
      console.log("❌ Error fetching patients:", error.message);
      Alert.alert("Error", "Failed to load patients list");
      setAllPatients([]);
      setFilteredPatientsList([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    isFirstLoad.current = true;
    setFilterType("All");
    setSearchText("");
    await fetchData();
    await fetchPatientList();
    setRefreshing(false);
  };

  const showLogoutPopupAndLogout = () => {
    setShowLogoutPopup(true);
    setTimeout(() => {
      setShowLogoutPopup(false);
      onLogout();
    }, 2000);
  };

  const confirmLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", onPress: showLogoutPopupAndLogout },
    ]);
  };

  const handlePatientDetailsPress = (item) => {
    console.log("📱 Opening patient details:");
    console.log("   PatientId:", item.patientId);
    console.log("   AdmissionId:", item.id);
    
    if (item.patientId && item.id) {
      onNavigate({
        patientId: item.patientId,
        admissionId: item.id,
        openTab: 'basic'
      });
    } else if (item.patientId) {
      onNavigate(item.patientId);
    } else {
      Alert.alert("Error", "Patient ID not found");
    }
  };

  const searchPatients = (text) => {
    setPatientSearch(text);
    if (text.trim()) {
      const filtered = allPatients.filter(patient => 
        (patient.patientName || patient.name || '').toLowerCase().includes(text.toLowerCase()) ||
        (patient.patientId || patient.id || '').toString().includes(text)
      );
      setFilteredPatientsList(filtered);
      setShowPatientDropdown(true);
    } else {
      setFilteredPatientsList(allPatients);
      setShowPatientDropdown(true);
    }
  };

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    setPatientSearch(patient.patientName || patient.name);
    setShowPatientDropdown(false);
  };

  // ✅ Handle Create Admission - FIXED with correct BASE_URL
  const handleCreateAdmission = async () => {
    if (!selectedPatient) {
      Alert.alert('Error', 'Please select a patient');
      return;
    }
    
    setCreatingAdmission(true);
    
    try {
      const response = await axios.post(`${BASE_URL}/create-admission`, {
        patientId: selectedPatient.patientId || selectedPatient.id,
        complaint: newComplaint,
        admissionType: newAdmissionType
      });
      
      if (response.data.status === 'success') {
        Alert.alert(
          '✅ Success', 
          `Admission created successfully!\nPatient: ${selectedPatient.patientName}\nAdmission ID: ${response.data.admissionId}`
        );
        
        setFabModalVisible(false);
        setSelectedPatient(null);
        setPatientSearch('');
        setNewComplaint('');
        setNewAdmissionType('O');
        
        onRefresh();
      } else {
        Alert.alert('Error', response.data.message || 'Failed to create admission');
      }
    } catch (error) {
      console.log('Create admission error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Could not connect to server');
    } finally {
      setCreatingAdmission(false);
    }
  };

  const filteredPatients = patientList.filter((item) => {
    const searchMatch =
      item.name?.toLowerCase().includes(searchText.toLowerCase()) ||
      item.id?.toString().includes(searchText) ||
      item.patientId?.toString().includes(searchText);
    return searchMatch;
  });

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
  

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2b78c5" barStyle="light-content" />

      <AppHeader 
        title="PatientVault" 
        showBell={false} 
        showLogout={true} 
        onLogout={confirmLogout}
        userName={name}
        employeeId={username}
        userRole="Doctor"
      />

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#777" />
          <TextInput
            placeholder="Search patient..."
            value={searchText}
            onChangeText={setSearchText}
            style={styles.searchInput}
            returnKeyType="done"
            placeholderTextColor="#999"
          />
        </View>
        <View>
          <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFilter(!showFilter)}>
            <Text style={styles.filterText}>{filterType === "InProgress" ? "In Progress" : filterType} ▼</Text>
          </TouchableOpacity>
          {showFilter && (
            <View style={styles.dropdown}>
              {["All", "Open", "InProgress", "Closed"].map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setFilterType(item);
                    setShowFilter(false);
                  }}
                >
                  <Text>{item === "InProgress" ? "In Progress" : item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
      
      <View style={styles.tableHeader}>
        <Text style={[styles.headerCell, styles.slNoCol]}>S.No</Text>
        <Text style={[styles.headerCell, styles.admissionIdCol]}>Admission ID</Text>
        <Text style={[styles.headerCell, styles.patientIdCol]}>Patient ID</Text>
        <Text style={[styles.headerCell, styles.nameCol, styles.headerNameLeft]}>Patient Name</Text>
        <Text style={[styles.headerCell, styles.statusCol]}>Status</Text>
      </View>

      <ScrollView
        style={styles.tableBody}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}>
        
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2b78c5" />
            <Text style={{ marginTop: 10 }}>Loading patients...</Text>
          </View>
        ) : filteredPatients.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No patients found</Text>
          </View>
        ) : (
          filteredPatients.map((item, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.patientCard}
              onPress={() => handlePatientDetailsPress(item)}>
              
              <View style={styles.mainRow}>
                <Text style={[styles.rowCell, styles.slNoCol]}>{index + 1}</Text>
                <Text style={[styles.rowCell, styles.admissionIdCol]}>{item.id}</Text>
                <Text style={[styles.rowCell, styles.patientIdCol]}>{item.patientId || '-'}</Text>
                <Text style={[styles.rowCell, styles.nameCol, styles.nameLeft]}>{item.name}</Text>
                <View style={[styles.statusContainer, { backgroundColor: getStatusBgColor(item.status), width: 70}]}>
                  <Text style={[styles.rowCell, styles.statusCol, { color: getStatusColor(item.status), fontWeight: '500' }]}>
                    {getStatusText(item.status)}
                  </Text>
                </View>
              </View>
              
              <View style={styles.subRow}>
                <Text style={styles.reasonText}>Reason: {item.complaint || 'No complaint'}</Text>
                <Text style={styles.dateText}>Admit Date: {formatDate(item.date)}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
      
      {/* FAB Button */}
      {!fabModalVisible && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => {
            setFabModalVisible(true);
            fetchAllPatients();
          }}
          activeOpacity={0.8}>
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}
      
      {/* New Admission Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={fabModalVisible}
        onRequestClose={() => {
          setFabModalVisible(false);
          setSelectedPatient(null);
          setPatientSearch('');
          setNewComplaint('');
          setNewAdmissionType('O');
        }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Admission</Text>
              <TouchableOpacity onPress={() => {
                setFabModalVisible(false);
                setSelectedPatient(null);
                setPatientSearch('');
                setNewComplaint('');
                setNewAdmissionType('O');
              }}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Select Patient *</Text>
              <View>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Search by patient name or ID..."
                  value={patientSearch}
                  onChangeText={searchPatients}
                  onFocus={() => setShowPatientDropdown(true)}
                />
                {showPatientDropdown && filteredPatientsList.length > 0 && (
                  <View style={styles.dropdownList}>
                    <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 200 }}>
                      {filteredPatientsList.map((patient, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.dropdownItem}
                          onPress={() => selectPatient(patient)}>
                          <Text style={styles.patientName}>{patient.patientName || patient.name}</Text>
                          <Text style={styles.patientIdText}>ID: {patient.patientId || patient.id}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
              
              {selectedPatient && (
                <View style={styles.selectedPatientInfo}>
                  <Ionicons name="person-circle" size={20} color="#2b78c5" />
                  <Text style={styles.selectedPatientText}>
                    {selectedPatient.patientName} (ID: {selectedPatient.patientId})
                  </Text>
                </View>
              )}
              
              <Text style={styles.inputLabel}>Complaint</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                placeholder="Enter complaint / reason"
                multiline={true}
                numberOfLines={3}
                value={newComplaint}
                onChangeText={setNewComplaint}
              />
              
              <Text style={styles.inputLabel}>Admission Type *</Text>
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[styles.typeButton, newAdmissionType === 'O' && styles.typeButtonActive]}
                  onPress={() => setNewAdmissionType('O')}>
                  <Text style={[styles.typeButtonText, newAdmissionType === 'O' && styles.typeButtonTextActive]}>Outpatient</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeButton, newAdmissionType === 'I' && styles.typeButtonActive]}
                  onPress={() => setNewAdmissionType('I')}>
                  <Text style={[styles.typeButtonText, newAdmissionType === 'I' && styles.typeButtonTextActive]}>Inpatient</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeButton, newAdmissionType === 'E' && styles.typeButtonActive]}
                  onPress={() => setNewAdmissionType('E')}>
                  <Text style={[styles.typeButtonText, newAdmissionType === 'E' && styles.typeButtonTextActive]}>Emergency</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.cancelBtn}
                onPress={() => {
                  setFabModalVisible(false);
                  setSelectedPatient(null);
                  setPatientSearch('');
                  setNewComplaint('');
                  setNewAdmissionType('O');
                }}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.createBtn, (!selectedPatient) && styles.createBtnDisabled]}
                onPress={handleCreateAdmission}
                disabled={!selectedPatient || creatingAdmission}>
                {creatingAdmission ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.createBtnText}>Create</Text>
                )}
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
      isFirstLoad.current = true;
      setFilterType("All");
      setSearchText("");
      fetchPatientList();
    }}>
    <Ionicons name="home" size={24} color="#2b78c5" />
    <Text style={[styles.navText, { color: "#2b78c5" }]}>Admission</Text>
  </TouchableOpacity>
  
  {/* 2. Patients Button */}
  <TouchableOpacity 
    style={styles.navItem} 
    onPress={() => {
      if (onNavigate) {
        onNavigate("allpatients");
      }
    }}>
    <Ionicons name="people-outline" size={24} color="#777" />
    <Text style={styles.navText}>Patients</Text>
  </TouchableOpacity>
  
  {/* 3. Dashboard Button */}
  <TouchableOpacity 
    style={styles.navItem} 
    onPress={() => {
      onNavigate && onNavigate("dashboard");
    }}>
    <Ionicons name="grid-outline" size={24} color="#777" />
    <Text style={styles.navText}>Dashboard</Text>
  </TouchableOpacity>
</View>

      <Modal
        transparent={true}
        visible={showLogoutPopup}
        animationType="fade"
        onRequestClose={() => setShowLogoutPopup(false)}>
        <View style={styles.popupOverlay}>
          <View style={styles.popupContainer}>
            <View style={styles.popupIcon}>
              <Ionicons name="log-out-outline" size={60} color="#2b78c5" />
            </View>
            <Text style={styles.popupTitle}>Logged Out!</Text>
            <Text style={styles.popupMessage}>Goodbye {name}! 👋</Text>
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar} />
            </View>
            <Text style={styles.popupTimer}>Redirecting to login...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f2f2f2" },
  searchContainer: { flexDirection: "row", padding: 12, backgroundColor: "#fff", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#eee" },
  searchBox: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: "#f2f2f2", borderRadius: 10, paddingHorizontal: 12, height: 45, marginRight: 10 },
  searchInput: { flex: 1, marginLeft: 8, height: 45, fontSize: 14 },
  filterBtn: { backgroundColor: "#f2f2f2", paddingHorizontal: 15, height: 45, borderRadius: 10, justifyContent: "center" },
  filterText: { fontSize: 14 },
  dropdown: { position: "absolute", right: 0, top: 50, backgroundColor: "#fff", borderRadius: 10, elevation: 6, width: 130, zIndex: 999, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 },
  dropdownItem: { padding: 12, borderBottomWidth: 0.5, borderColor: "#ddd" },
  
  tableHeader: { 
    flexDirection: 'row', 
    backgroundColor: '#2b78c5', 
    paddingVertical: 12, 
    paddingHorizontal: 8, 
    marginHorizontal: 10, 
    borderRadius: 8, 
    marginBottom: 5,
  },
  
  tableBody: { 
    flex: 1, 
    marginHorizontal: 10, 
    marginBottom: 10, 
    backgroundColor: '#fff', 
    borderRadius: 8,
  },
  
  headerNameLeft: { textAlign: 'left', paddingLeft: 5 },
  nameLeft: { textAlign: 'left', paddingLeft: 5 },
  headerCell: { color: '#fff', fontWeight: 'bold', fontSize: 12, textAlign: 'center' },
  patientCard: { backgroundColor: '#fff', marginBottom: 1, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  mainRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 8, backgroundColor: '#fff', alignItems: 'center' },
  rowCell: { fontSize: 12, color: '#333', textAlign: 'center' },
  statusContainer: { width: 80, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  subRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingBottom: 10, paddingTop: 4, backgroundColor: '#fafafa', borderBottomWidth: 1, borderBottomColor: '#eee', flexWrap: 'wrap' },
  reasonText: { fontSize: 11, color: '#666', flex: 1, marginLeft: 35 },
  dateText: { fontSize: 11, color: '#888', textAlign: 'right', marginRight: 8, flexShrink: 0 },
  slNoCol: { width: 40 },
  patientIdCol: { width: 70 },
  admissionIdCol: { width: 85 },
  nameCol: { width: 110 },
  statusCol: { width: 80, textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#999' },
  bottomNav: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 12, borderTopWidth: 1, borderColor: "#ddd", backgroundColor: "#fff" },
  navItem: { alignItems: "center" },
  navText: { fontSize: 12, marginTop: 3 },
  popupOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center' },
  popupContainer: { width: '80%', backgroundColor: '#fff', borderRadius: 20, padding: 25, alignItems: 'center', elevation: 10 },
  popupIcon: { marginBottom: 15 },
  popupTitle: { fontSize: 22, fontWeight: 'bold', color: '#2b78c5', marginBottom: 10 },
  popupMessage: { fontSize: 16, color: '#333', textAlign: 'center', marginBottom: 20 },
  progressBarContainer: { width: '100%', height: 4, backgroundColor: '#e0e0e0', borderRadius: 2, overflow: 'hidden', marginBottom: 10 },
  progressBar: { width: '100%', height: '100%', backgroundColor: '#4CAF50', borderRadius: 2 },
  popupTimer: { fontSize: 12, color: '#999' },
  
  // FAB and Modal Styles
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
    backgroundColor: '#fff',
    borderRadius: 16,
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
    marginBottom: 6,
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
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 5,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2b78c5',
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#2b78c5',
  },
  typeButtonText: {
    color: '#2b78c5',
    fontWeight: '500',
  },
  typeButtonTextActive: {
    color: '#fff',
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
  createBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2b78c5',
    alignItems: 'center',
  },
  createBtnDisabled: {
    backgroundColor: '#ccc',
  },
  createBtnText: {
    color: '#fff',
    fontWeight: '500',
  },
  dropdownList: {
    maxHeight: 200,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginTop: 5,
    elevation: 3,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  patientName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  patientIdText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  selectedPatientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f0fe',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  selectedPatientText: {
    fontSize: 14,
    color: '#2b78c5',
    fontWeight: '500',
  },
});