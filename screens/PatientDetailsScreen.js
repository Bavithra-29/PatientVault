import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Modal,
  FlatList,
  Linking,
  RefreshControl,
  Image,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as ImagePicker from 'expo-image-picker';

export default function PatientDetailsScreen({ route, onNavigate, onPreviousVisitNav }) {
  
  const { admissionId, patientId, openTab, previousVisitId, isPreviousVisit } = route.params || {};
  //const BASE_URL = "http://192.168.29.197:2923";
  const BASE_URL = "http://172.25.125.3:2923";
  //const BASE_URL = "http://10.15.230.3:2923";
  
  console.log("🔍 PatientDetailsScreen - route.params:", route.params);
  console.log("🔍 admissionId:", admissionId);
  console.log("🔍 patientId:", patientId);
  console.log("🔍 openTab:", openTab);
  console.log("🔍 previousVisitId:", previousVisitId);
  console.log("🔍 isPreviousVisit:", isPreviousVisit);

  const [patient, setPatient] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(openTab || "basic");

  const [employees, setEmployees] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [serviceItems, setServiceItems] = useState([]);
  const [serviceGroups, setServiceGroups] = useState([]);
  const [showGroupDropdown, setShowGroupDropdown] = useState(false);
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);
  
  // ✅ Patient Photo State
  const [patientPhoto, setPatientPhoto] = useState(null);
  
  // ✅ Photo Update States
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [updatingPhoto, setUpdatingPhoto] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  
  const [vitalsModalVisible, setVitalsModalVisible] = useState(false);
  const [submittingVitals, setSubmittingVitals] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showEmployeeModalDropdown, setShowEmployeeModalDropdown] = useState(false);
  const [newVitals, setNewVitals] = useState({
    temperature: '',
    weight: '',
    systolicBP: '',
    diastolicBP: '',
    pulse: '',
  });

  const [servicesModalVisible, setServicesModalVisible] = useState(false);
  const [submittingService, setSubmittingService] = useState(false);
  const [newService, setNewService] = useState({
    serviceGroupId: '',
    serviceGroupName: '',
    serviceItemId: '',
    serviceName: '',
    quantity: '1',
    unitPrice: '',
    extraCharge: '0',
    totalAmount: '',
  });

  const [previousVisits, setPreviousVisits] = useState([]);
  const [loadingVisits, setLoadingVisits] = useState(false);
  const [navigationStack, setNavigationStack] = useState([]);

  // Check if case is closed
  const isClosed = patient?.status === "C" || patient?.status === "Closed";

  useEffect(() => {
    if (isPreviousVisit && admissionId) {
      console.log("📋 Loading Previous Visit by Admission ID:", admissionId);
      loadAllData();
      loadServiceItems();
      fetchEmployees();
    }
    else if (patientId && !patientId.toString().startsWith('2627')) {
      console.log("📋 Loading by Patient ID:", patientId);
      fetchPatientDetailsByPatientId(patientId);
      loadServiceItems();
      fetchEmployees();
    } 
    else if (admissionId) {
      console.log("📋 Loading by Admission ID:", admissionId);
      loadAllData();
      loadServiceItems();
      fetchEmployees();
    } 
    else {
      Alert.alert("Error", "No patient ID or admission ID provided");
      setLoading(false);
    }
  }, [admissionId, patientId, isPreviousVisit]);

  useEffect(() => {
    if (previousVisitId) {
      console.log("🆕 Loading previous visit:", previousVisitId);
      const loadPrev = async () => {
        setLoading(true);
        setActiveTab("services");
        try {
          const [patientRes, vitalsRes, servicesRes] = await Promise.all([
            axios.get(`${BASE_URL}/patient/details/${previousVisitId}`),
            axios.get(`${BASE_URL}/patient/vitals/${previousVisitId}`),
            axios.get(`${BASE_URL}/patient/services/${previousVisitId}`),
          ]);
          if (patientRes.data && !patientRes.data.error) {
            setPatient(patientRes.data);
            setPatientPhoto(patientRes.data.patientPhoto);
            if (patientRes.data.patientId) await fetchPreviousVisits(patientRes.data.patientId);
          } else {
            setPatient(null);
          }
          setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
          setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
          await fetchDocuments();
        } catch (e) {
          console.log("Error loading previous visit:", e);
          Alert.alert("Error", "Failed to load previous visit");
        } finally {
          setLoading(false);
        }
      };
      loadPrev();
      loadServiceItems();
      fetchEmployees();
    }
  }, [previousVisitId]);

  useEffect(() => {
    if (vitalsModalVisible) {
      fetchEmployees();
    }
  }, [vitalsModalVisible]);

  // ✅ Image Picker Function with Camera & Gallery Options
  const selectNewPhoto = async () => {
    try {
      Alert.alert(
        'Update Photo',
        'Choose an option',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Take Photo', onPress: () => openCamera() },
          { text: 'Choose from Gallery', onPress: () => openGallery() },
        ],
        { cancelable: true }
      );
    } catch (error) {
      console.log('Error:', error);
    }
  };

  // ✅ Open Camera
  const openCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please grant camera permission to take photos');
        return;
      }
      
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });
      
      if (!result.canceled) {
        const asset = result.assets[0];
        setSelectedPhoto(asset);
        setPhotoModalVisible(true);
      }
    } catch (error) {
      console.log('Camera error:', error);
      Alert.alert('Error', 'Failed to open camera');
    }
  };

  // ✅ Open Gallery
  const openGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please grant gallery permission to select photos');
        return;
      }
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });
      
      if (!result.canceled) {
        const asset = result.assets[0];
        setSelectedPhoto(asset);
        setPhotoModalVisible(true);
      }
    } catch (error) {
      console.log('Gallery error:', error);
      Alert.alert('Error', 'Failed to open gallery');
    }
  };

  // ✅ Upload Updated Photo
const uploadUpdatedPhoto = async () => {
  console.log("1. Starting upload...");
  if (!selectedPhoto) {
    console.log("2. No selected photo");
    return;
  }
  
  setUpdatingPhoto(true);
  
  try {
    const formData = new FormData();
    formData.append('patientId', patient.patientId);
    
    // Get filename from URI
    const uriParts = selectedPhoto.uri.split('.');
    const fileType = uriParts[uriParts.length - 1];
    
    formData.append('photo', {
      uri: selectedPhoto.uri,
      name: `photo_${Date.now()}.${fileType}`,
      type: `image/${fileType}`,
    });
    
    const response = await axios.post(`${BASE_URL}/patient/update-photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    
    if (response.data.status === 'success') {
      Alert.alert('✅ Success', 'Photo updated successfully');
      setPatientPhoto(response.data.photoPath);
      setPhotoModalVisible(false);
      setSelectedPhoto(null);
      
      if (patient.patientId) {
        await fetchPatientDetailsByPatientId(patient.patientId.toString());
      }
    } else {
      Alert.alert('Error', response.data.message || 'Failed to update photo');
    }
  } catch (error) {
    Alert.alert('Error', 'Could not update photo');
  } finally {
    setUpdatingPhoto(false);
  }
};

  const fetchPatientDetailsByPatientId = async (patientId) => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/patient/details/by-patient-id/${patientId}`);
      
      if (response.data && response.data.status === "success") {
        // ✅ Set patient photo
        setPatientPhoto(response.data.patientPhoto);
        
        let latestAdmissionId = response.data.latestAdmissionId;
        
        if (!latestAdmissionId || latestAdmissionId.toString() === patientId) {
          console.log("⚠️ AdmissionId missing or incorrect, fetching from /get-admission-id endpoint");
          try {
            const admissionRes = await axios.get(`${BASE_URL}/patient/get-admission-id/${patientId}`);
            if (admissionRes.data.admissionId) {
              latestAdmissionId = admissionRes.data.admissionId;
              console.log("✅ Got correct AdmissionId:", latestAdmissionId);
            }
          } catch (err) {
            console.log("Error fetching admissionId:", err);
          }
        }
        
        const mappedPatient = {
          patientId: response.data.patientId,
          patientName: response.data.patientName,
          phoneNo: response.data.phoneNo,
          gender: response.data.gender,
          age: response.data.age,
          city: response.data.city,
          address: response.data.address,
          dob: response.data.dob,
          registrationDate: response.data.registrationDate,
          status: response.data.admissionStatus || "No Active Admission",
          admissionId: latestAdmissionId,
          admitDate: response.data.admitDate,
          complaint: response.data.complaint || "No active admission",
        };
        
        console.log("✅ Mapped patient - AdmissionId:", mappedPatient.admissionId, "PatientId:", mappedPatient.patientId);
        setPatient(mappedPatient);
        
        if (latestAdmissionId) {
          try {
            const [vitalsRes, servicesRes] = await Promise.all([
              axios.get(`${BASE_URL}/patient/vitals/${latestAdmissionId}`),
              axios.get(`${BASE_URL}/patient/services/${latestAdmissionId}`),
            ]);
            setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
            setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
            await fetchDocumentsByAdmissionId(latestAdmissionId);
          } catch (err) {
            console.log("Error fetching vitals/services:", err);
          }
        } else {
          setVitals([]);
          setServices([]);
          setDocuments([]);
        }
        
        await fetchPreviousVisits(patientId);
      } else {
        setPatient(null);
        Alert.alert("Error", "Patient not found");
      }
    } catch (error) {
      console.log("Error fetching patient by ID:", error);
      Alert.alert("Error", "Failed to load patient details");
    } finally {
      setLoading(false);
    }
  };

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [patientRes, vitalsRes, servicesRes] = await Promise.all([
        axios.get(`${BASE_URL}/patient/details/${admissionId}`),
        axios.get(`${BASE_URL}/patient/vitals/${admissionId}`),
        axios.get(`${BASE_URL}/patient/services/${admissionId}`),
      ]);

      if (patientRes.data && !patientRes.data.error) {
        setPatient(patientRes.data);
        // ✅ Set patient photo
        setPatientPhoto(patientRes.data.patientPhoto);
        if (patientRes.data.patientId) {
          await fetchPreviousVisits(patientRes.data.patientId);
        }
      } else {
        setPatient(null);
      }

      setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
      setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
      await fetchDocuments();
    } catch (err) {
      console.log("API ERROR:", err);
      Alert.alert("Error", "Failed to load patient details");
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    if (!admissionId) return;
    try {
      const response = await axios.get(`${BASE_URL}/api/admission-services/${admissionId}`);
      if (response.data.success) {
        const docsWithReports = response.data.data.filter(item => item.reportPath);
        setDocuments(docsWithReports);
      }
    } catch (error) {
      console.log('Error fetching documents:', error);
    }
  };

  const fetchDocumentsByAdmissionId = async (admId) => {
    try {
      const response = await axios.get(`${BASE_URL}/api/admission-services/${admId}`);
      if (response.data.success) {
        const docsWithReports = response.data.data.filter(item => item.reportPath);
        setDocuments(docsWithReports);
      }
    } catch (error) {
      console.log('Error fetching documents:', error);
    }
  };

  const fetchPreviousVisits = async (patientId) => {
    if (!patientId) return;
    setLoadingVisits(true);
    const currentAdmissionId = admissionId || patient?.admissionId;
    try {
      const response = await axios.get(
        `${BASE_URL}/patient/previous-visits/${patientId}`,
        { params: { currentAdmissionId: currentAdmissionId || 0 } }
      );
      if (response.data && Array.isArray(response.data)) {
        setPreviousVisits(response.data);
      } else {
        setPreviousVisits([]);
      }
    } catch (error) {
      console.log("Error fetching previous visits:", error);
      setPreviousVisits([]);
    } finally {
      setLoadingVisits(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/patient/employees/list`);
      if (res.data.status === "success") {
        setEmployees(res.data.data);
      } else if (Array.isArray(res.data)) {
        setEmployees(res.data);
      } else {
        setEmployees([]);
      }
    } catch (err) {
      console.log("Error fetching employees:", err);
      setEmployees([]);
    }
  };

  // ✅ Refresh vitals only
  const refreshVitalsOnly = async () => {
    const currentAdmissionId = patient?.admissionId || admissionId;
    if (!currentAdmissionId) {
      console.log("⚠️ Cannot refresh vitals: No admission ID");
      return;
    }
    
    try {
      console.log("🔄 Refreshing vitals for AdmissionId:", currentAdmissionId);
      const vitalsRes = await axios.get(`${BASE_URL}/patient/vitals/${currentAdmissionId}`);
      setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
    } catch (error) {
      console.log("Error refreshing vitals:", error);
    }
  };

  // ✅ Refresh services only
  const refreshServicesOnly = async () => {
    const currentAdmissionId = patient?.admissionId || admissionId;
    if (!currentAdmissionId) {
      console.log("⚠️ Cannot refresh services: No admission ID");
      return;
    }
    
    try {
      console.log("🔄 Refreshing services for AdmissionId:", currentAdmissionId);
      const servicesRes = await axios.get(`${BASE_URL}/patient/services/${currentAdmissionId}`);
      setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
      await fetchDocumentsByAdmissionId(currentAdmissionId);
      console.log("✅ Services refresh completed");
    } catch (error) {
      console.log("Error refreshing services:", error);
    }
  };

  // ✅ Refresh documents only
const refreshDocumentsOnly = async () => {
  const currentAdmissionId = patient?.admissionId || admissionId;
  if (!currentAdmissionId) {
    console.log("⚠️ Cannot refresh documents: No admission ID");
    return;
  }
  
  try {
    console.log("🔄 Refreshing documents for AdmissionId:", currentAdmissionId);
    await fetchDocumentsByAdmissionId(currentAdmissionId);
    console.log("✅ Documents refresh completed");
  } catch (error) {
    console.log("Error refreshing documents:", error);
  }
};

  // ✅ Refresh function that preserves patient data
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const currentAdmissionId = patient?.admissionId || admissionId;
      
      if (currentAdmissionId && !currentAdmissionId.toString().startsWith('2604')) {
        console.log("🔄 Refreshing data for AdmissionId:", currentAdmissionId);
        
        const vitalsRes = await axios.get(`${BASE_URL}/patient/vitals/${currentAdmissionId}`);
        setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
        
        const servicesRes = await axios.get(`${BASE_URL}/patient/services/${currentAdmissionId}`);
        setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
        
        await fetchDocumentsByAdmissionId(currentAdmissionId);
        
        const patientRes = await axios.get(`${BASE_URL}/patient/details/${currentAdmissionId}`);
        if (patientRes.data && !patientRes.data.error) {
          setPatient(prev => ({
            ...prev,
            status: patientRes.data.status,
            complaint: patientRes.data.complaint,
          }));
          setPatientPhoto(patientRes.data.patientPhoto);
        }
      } 
      else if (patient?.patientId) {
        console.log("🔄 Refreshing data for PatientId:", patient.patientId);
        await fetchPatientDetailsByPatientId(patient.patientId);
      }
      
      await fetchEmployees();
      console.log("✅ Refresh completed successfully");
    } catch (error) {
      console.log("❌ Error during refresh:", error);
      Alert.alert("Error", "Failed to refresh data");
    } finally {
      setRefreshing(false);
    }
  };

  const formatVitalDateTime = (dateString) => {
    if (!dateString) return { date: "N/A", time: "" };
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return {
      date: `${day} ${month} ${year}`,
      time: `${hours}:${minutes} ${ampm}`
    };
  };

  const getEmployeeName = (employeeId) => {
    if (!employeeId) return "Unknown";
    const emp = employees.find(e => String(e.id) === String(employeeId));
    return emp ? emp.name : "Unknown";
  };

  const formatBP = (item) => {
    if (item.bp) return item.bp;
    const systolic = item.systolicBP || item.systolicbp;
    const diastolic = item.diastolicBP || item.diastolicbp;
    if (systolic && diastolic) return `${systolic}/${diastolic}`;
    if (systolic) return `${systolic}/-`;
    return '-';
  };

  const loadServiceItems = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/patient/service/items`);
      if (response.data && response.data.length > 0) {
        setServiceItems(response.data);
        const groups = [];
        const groupMap = new Map();
        response.data.forEach(item => {
          if (!groupMap.has(item.serviceGroupId)) {
            groupMap.set(item.serviceGroupId, {
              serviceGroupId: item.serviceGroupId,
              serviceGroupName: item.serviceGroupName,
            });
            groups.push({
              serviceGroupId: item.serviceGroupId,
              serviceGroupName: item.serviceGroupName,
            });
          }
        });
        setServiceGroups(groups);
      }
    } catch (error) {
      console.log("Error loading service items:", error);
    }
  };

  const filterItemsByGroup = (groupId) => {
    const filtered = serviceItems.filter(item => item.serviceGroupId === groupId);
    setFilteredItems(filtered);
    setShowItemDropdown(true);
  };

  const selectGroup = (group) => {
    setNewService({
      ...newService,
      serviceGroupId: group.serviceGroupId.toString(),
      serviceGroupName: group.serviceGroupName,
      serviceItemId: '',
      serviceName: '',
      unitPrice: '',
      totalAmount: '',
    });
    setShowGroupDropdown(false);
    filterItemsByGroup(group.serviceGroupId);
  };

  const selectItem = (item) => {
    const qty = parseInt(newService.quantity) || 1;
    const extra = parseFloat(newService.extraCharge) || 0;
    const total = (item.amount * qty) + extra;
    setNewService({
      ...newService,
      serviceItemId: item.serviceItemId.toString(),
      serviceName: item.serviceName,
      unitPrice: item.amount.toString(),
      totalAmount: total.toString(),
    });
    setShowItemDropdown(false);
  };

  const updateQuantity = (text) => {
    const qty = parseInt(text) || 0;
    const price = parseFloat(newService.unitPrice) || 0;
    const extra = parseFloat(newService.extraCharge) || 0;
    const total = (price * qty) + extra;
    setNewService({
      ...newService,
      quantity: text,
      totalAmount: total.toString(),
    });
  };

  const updateExtraCharge = (text) => {
    const extra = parseFloat(text) || 0;
    const qty = parseInt(newService.quantity) || 1;
    const price = parseFloat(newService.unitPrice) || 0;
    const total = (price * qty) + extra;
    setNewService({
      ...newService,
      extraCharge: text,
      totalAmount: total.toString(),
    });
  };

  const markServiceCompleted = async (serviceDetailSlNo) => {
    if (isClosed) {
      Alert.alert("Info", "Cannot modify services in a closed case");
      return false;
    }
    try {
      const response = await axios.put(`${BASE_URL}/service/complete/${serviceDetailSlNo}`);
      if (response.data === "Service Completed Successfully") {
        return true;
      }
      return false;
    } catch (error) {
      console.log("Error completing service:", error);
      return false;
    }
  };

  const areAllServicesCompleted = () => {
    if (!services || services.length === 0) return false;
    return services.every(service => service.serviceStatus === "C");
  };

  const uploadDocument = async (serviceDetailSlNo, serviceName) => {
    if (isClosed) {
      Alert.alert("Info", "Cannot upload documents in a closed case");
      return;
    }
    
    const currentAdmissionId = patient?.admissionId || admissionId;
    
    console.log("🔍 DEBUG - Upload Document:");
    console.log("   admissionId from route:", admissionId);
    console.log("   patient?.admissionId:", patient?.admissionId);
    console.log("   ✅ Using currentAdmissionId:", currentAdmissionId);
    console.log("   serviceDetailSlNo:", serviceDetailSlNo);
    console.log("   serviceName:", serviceName);
    
    if (!currentAdmissionId) {
      Alert.alert("Error", "No admission found to upload document");
      return;
    }

    if (currentAdmissionId.toString().startsWith('2604')) {
      console.error("❌ ERROR: Using PatientId instead of AdmissionId!");
      Alert.alert("Error", "Invalid Admission ID. Please refresh the page.");
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUploading(true);
        
        const formData = new FormData();
        formData.append('report', {
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream'
        });
        formData.append('admissionId', currentAdmissionId.toString());
        formData.append('serviceDetailSlNo', serviceDetailSlNo.toString());
        formData.append('performedBy', '2026004');
        
        console.log("📤 Uploading document with:");
        console.log("   admissionId:", currentAdmissionId);
        console.log("   serviceDetailSlNo:", serviceDetailSlNo);
        
        const response = await axios.post(`${BASE_URL}/api/upload-report`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        if (response.data.success) {
          Alert.alert('✅ Success', `"${serviceName}" uploaded successfully!`);
          
          await markServiceCompleted(serviceDetailSlNo);
          
          setTimeout(async () => {
            const servicesRes = await axios.get(`${BASE_URL}/patient/services/${currentAdmissionId}`);
            setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
            await fetchDocumentsByAdmissionId(currentAdmissionId);
          }, 500);
        } else {
          Alert.alert('❌ Error', response.data.message || 'Failed to upload document');
        }
      }
    } catch (error) {
      console.log('Upload error:', error);
      Alert.alert('❌ Error', 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

const viewDocument = async (document) => {
  try {
    const downloadUrl = `${BASE_URL}/api/view-report/${document.admissionServiceDetailSlNo}`;
    console.log("📄 Opening document URL:", downloadUrl);
    
    const isPdf = document.reportPath?.endsWith('.pdf');
    const isImage = document.reportPath?.endsWith('.jpg') || document.reportPath?.endsWith('.jpeg') || document.reportPath?.endsWith('.png');
    const isDocx = document.reportPath?.endsWith('.docx') || document.reportPath?.endsWith('.doc');
    
    if (isPdf || isImage) {
      // PDF & Images - Direct browser preview
      const supported = await Linking.canOpenURL(downloadUrl);
      if (supported) {
        await Linking.openURL(downloadUrl);
      } else {
        Alert.alert('Error', 'Cannot open this document');
      }
    } else if (isDocx) {
      // DOCX - Download and share
      try {
        // Check if sharing is available
        const isSharingAvailable = await Sharing.isAvailableAsync();
        console.log("Sharing available:", isSharingAvailable);
        
        if (!isSharingAvailable) {
          // Fallback to browser
          await Linking.openURL(downloadUrl);
          return;
        }
        
        // Create file URI
        const fileName = `report_${document.admissionServiceDetailSlNo}.docx`;
        const fileUri = FileSystem.documentDirectory + fileName;
        console.log("Downloading to:", fileUri);
        
        // Download file
        const downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);
        console.log("Download status:", downloadResult.status);
        
        if (downloadResult.status === 200) {
          // Share the file
          await Sharing.shareAsync(fileUri, {
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            dialogTitle: 'Open with',
          });
        } else {
          Alert.alert('Error', 'Failed to download file');
        }
      } catch (shareError) {
        console.log("Share error:", shareError);
        // Fallback - open in browser
        await Linking.openURL(downloadUrl);
      }
    } else {
      // Other files - Open in browser
      const supported = await Linking.canOpenURL(downloadUrl);
      if (supported) {
        await Linking.openURL(downloadUrl);
      } else {
        Alert.alert('Error', 'Cannot open this document');
      }
    }
  } catch (error) {
    console.log("Error opening document:", error);
    Alert.alert('Error', 'Failed to open document: ' + error.message);
  }
};

  const deleteDocument = async (document) => {
    Alert.alert(
      "Delete Report",
      `Are you sure you want to delete "${document.serviceName}" report?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setUploading(true);
              await axios.delete(`${BASE_URL}/api/delete-report/${document.admissionServiceDetailSlNo}`);
              Alert.alert("✅ Success", "Report deleted successfully");
              if (admissionId) {
                await fetchDocuments();
              } else if (patient?.admissionId) {
                await fetchDocumentsByAdmissionId(patient.admissionId);
              }
              const currentAdmissionId = admissionId || patient?.admissionId;
              if (currentAdmissionId) {
                const servicesRes = await axios.get(`${BASE_URL}/patient/services/${currentAdmissionId}`);
                setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
              }
            } catch (error) {
              Alert.alert("❌ Error", "Failed to delete report");
            } finally {
              setUploading(false);
            }
          }
        }
      ]
    );
  };

  const deleteVital = async (vitalRecord) => {
    if (isClosed) {
      Alert.alert("Info", "Cannot delete vitals from a closed case");
      return;
    }
    
    const vitalId = vitalRecord.vitalsId || vitalRecord.vitalId || vitalRecord.id || vitalRecord.VitalSlNo;
    
    if (!vitalId) {
      console.error("❌ Cannot delete vital: No ID found in record:", vitalRecord);
      Alert.alert("Error", "Cannot identify this vital record for deletion");
      return;
    }
    
    console.log("🗑️ Deleting vital with ID:", vitalId);
    
    Alert.alert(
      "Delete Vital",
      "Are you sure you want to delete this vital record?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await axios.delete(`${BASE_URL}/patient/deleteVital/${vitalId}`);
              if (response.data === "Vital Deleted Successfully") {
                Alert.alert("✅ Success", "Vital record deleted successfully");
                const currentAdmissionId = admissionId || patient?.admissionId;
                if (currentAdmissionId) {
                  const vitalsRes = await axios.get(`${BASE_URL}/patient/vitals/${currentAdmissionId}`);
                  setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
                }
              } else {
                Alert.alert("Error", response.data || "Failed to delete vital");
              }
            } catch (error) {
              console.log("Error deleting vital:", error);
              Alert.alert("Error", "Could not delete vital record");
            }
          }
        }
      ]
    );
  };

  const deleteService = async (serviceDetailSlNo, serviceName) => {
    if (isClosed) {
      Alert.alert("Info", "Cannot delete services from a closed case");
      return;
    }
    
    Alert.alert(
      "Delete Service",
      `Are you sure you want to delete "${serviceName}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await axios.delete(`${BASE_URL}/patient/deleteService/${serviceDetailSlNo}`);
              if (response.data === "Service Deleted Successfully") {
                Alert.alert("✅ Success", "Service deleted successfully");
                const currentAdmissionId = admissionId || patient?.admissionId;
                if (currentAdmissionId) {
                  const servicesRes = await axios.get(`${BASE_URL}/patient/services/${currentAdmissionId}`);
                  setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
                }
              } else {
                Alert.alert("Error", response.data || "Failed to delete service");
              }
            } catch (error) {
              console.log("Error deleting service:", error);
              Alert.alert("Error", "Could not delete service");
            }
          }
        }
      ]
    );
  };

  const checkAndUpdateStatusOnVitals = async () => {
    const currentStatus = patient?.status;
    const currentAdmissionId = admissionId || patient?.admissionId;
    if (currentStatus === "O" && currentAdmissionId) {
      try {
        const response = await axios.put(`${BASE_URL}/updateStatus/${currentAdmissionId}?status=I`);
        if (response.data === "Status Updated Successfully") {
          await loadAllData();
        }
      } catch (error) {
        console.log("Error auto-updating status:", error);
      }
    }
  };

  const updateStatusToClosed = async () => {
    const currentAdmissionId = admissionId || patient?.admissionId;
    if (!currentAdmissionId) {
      Alert.alert("Error", "No admission found to close");
      return;
    }

    if (!areAllServicesCompleted()) {
      const pendingServices = services.filter(s => s.serviceStatus !== "C").map(s => s.serviceName).join(", ");
      Alert.alert(
        "Cannot Close Case",
        `Please complete all services before closing the case.\n\nPending services: ${pendingServices}`,
        [{ text: "OK" }]
      );
      return;
    }
    try {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      const dischargeDate = `${year}-${month}-${day}`;
      
      const response = await axios.put(
        `${BASE_URL}/updateStatus/${currentAdmissionId}?status=C&dischargeDate=${dischargeDate}`
      );
      
      if (response.data === "Status Updated Successfully") {
        Alert.alert("✅ Success", "Case closed successfully");
        loadAllData();
      } else {
        Alert.alert("Error", response.data || "Failed to close case");
      }
    } catch (error) {
      console.log("Error closing case:", error);
      Alert.alert("Error", "Could not close case");
    }
  };

  const showCloseOptions = () => {
    Alert.alert(
      "Close Case",
      "Are you sure you want to close this case?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Yes, Close", onPress: updateStatusToClosed, style: "destructive" }
      ]
    );
  };

  const handleAddVitals = async () => {
    if (isClosed) {
      Alert.alert("Info", "Cannot add vitals to a closed case");
      return;
    }
    
    const currentAdmissionId = patient?.admissionId || admissionId;
    
    console.log("🔍 DEBUG - Adding Vitals:");
    console.log("   admissionId from route:", admissionId);
    console.log("   patient?.admissionId:", patient?.admissionId);
    console.log("   ✅ Using currentAdmissionId:", currentAdmissionId);
    console.log("   patient?.patientId:", patient?.patientId);
    
    if (!currentAdmissionId) {
      Alert.alert("Error", "No admission found to add vitals");
      return;
    }

    if (currentAdmissionId.toString().startsWith('2604')) {
      console.error("❌ ERROR: Using PatientId instead of AdmissionId!");
      Alert.alert("Error", "Invalid Admission ID. Please refresh the page.");
      return;
    }

    if (!newVitals.temperature || !newVitals.weight || !newVitals.systolicBP || !newVitals.diastolicBP || !newVitals.pulse) {
      Alert.alert("Error", "Please fill all vitals fields");
      return;
    }
    if (!selectedEmployee) {
      Alert.alert("Error", "Please select who recorded this");
      return;
    }

    let systolicBP = parseInt(newVitals.systolicBP);
    let diastolicBP = parseInt(newVitals.diastolicBP);

    if (isNaN(systolicBP) || isNaN(diastolicBP)) {
      Alert.alert("Error", "Please enter valid Systolic and Diastolic BP values");
      return;
    }

    if (systolicBP < 50 || systolicBP > 250) {
      Alert.alert("Error", "Systolic BP should be between 50-250 mmHg");
      return;
    }

    if (diastolicBP < 30 || diastolicBP > 150) {
      Alert.alert("Error", "Diastolic BP should be between 30-150 mmHg");
      return;
    }

    setSubmittingVitals(true);

    try {
      const payload = {
        admissionId: parseInt(currentAdmissionId),
        temperature: parseFloat(newVitals.temperature),
        weight: parseFloat(newVitals.weight),
        systolicBP: systolicBP,
        diastolicBP: diastolicBP,
        pulse: parseInt(newVitals.pulse),
        recordedBy: selectedEmployee.id,
      };

      console.log("📤 Sending vitals payload with AdmissionId:", payload.admissionId);
      const response = await axios.post(`${BASE_URL}/patient/addVitals`, payload);

      if (response.data === "Vitals Added Successfully") {
        Alert.alert("✅ Success", "Vitals added successfully!");
        setVitalsModalVisible(false);
        setNewVitals({ temperature: '', weight: '', systolicBP: '', diastolicBP: '', pulse: '' });
        setSelectedEmployee(null);
        setShowEmployeeModalDropdown(false);
        
        const vitalsRes = await axios.get(`${BASE_URL}/patient/vitals/${currentAdmissionId}`);
        setVitals(Array.isArray(vitalsRes.data) ? vitalsRes.data : []);
        await checkAndUpdateStatusOnVitals();
      } else {
        Alert.alert("Error", response.data || "Failed to add vitals");
      }
    } catch (error) {
      console.log("Error adding vitals:", error);
      Alert.alert("Error", error.response?.data || "Could not connect to server.");
    } finally {
      setSubmittingVitals(false);
    }
  };

  const handleAddService = async () => {
    if (isClosed) {
      Alert.alert("Info", "Cannot add services to a closed case");
      return;
    }
    
    const currentAdmissionId = patient?.admissionId || admissionId;
    
    console.log("🔍 DEBUG - Adding Service:");
    console.log("   admissionId from route:", admissionId);
    console.log("   patient?.admissionId:", patient?.admissionId);
    console.log("   ✅ Using currentAdmissionId:", currentAdmissionId);
    
    if (!currentAdmissionId) {
      Alert.alert("Error", "No admission found to add service");
      return;
    }

    if (currentAdmissionId.toString().startsWith('2604')) {
      console.error("❌ ERROR: Using PatientId instead of AdmissionId!");
      Alert.alert("Error", "Invalid Admission ID. Please refresh the page.");
      return;
    }

    if (!newService.serviceItemId) {
      Alert.alert("Error", "Please select a service");
      return;
    }
    if (!newService.quantity || parseInt(newService.quantity) <= 0) {
      Alert.alert("Error", "Please enter valid quantity");
      return;
    }

    setSubmittingService(true);

    try {
      const payload = {
        admissionId: parseInt(currentAdmissionId),
        serviceGroupId: parseInt(newService.serviceGroupId),
        serviceItemId: parseInt(newService.serviceItemId),
        quantity: parseInt(newService.quantity),
        unitPrice: parseFloat(newService.unitPrice),
        extraCharge: parseFloat(newService.extraCharge) || 0,
        performedBy: 2026004,
      };

      console.log("📤 Sending service payload with AdmissionId:", payload.admissionId);
      const response = await axios.post(`${BASE_URL}/patient/addService`, payload);

      if (response.data === "Service Added Successfully") {
        Alert.alert("✅ Success", "Service added successfully!");
        setServicesModalVisible(false);
        setNewService({
          serviceGroupId: '',
          serviceGroupName: '',
          serviceItemId: '',
          serviceName: '',
          quantity: '1',
          unitPrice: '',
          extraCharge: '0',
          totalAmount: ''
        });
        setFilteredItems([]);
        
        const servicesRes = await axios.get(`${BASE_URL}/patient/services/${currentAdmissionId}`);
        setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
      } else {
        Alert.alert("Error", response.data || "Failed to add service");
      }
    } catch (error) {
      console.log("Error adding service:", error);
      Alert.alert("Error", error.response?.data || "Could not connect to server.");
    } finally {
      setSubmittingService(false);
    }
  };

  const handleBack = () => {
    if (navigationStack.length > 0) {
      const previousAdmissionId = navigationStack[navigationStack.length - 1];
      setNavigationStack(prevStack => prevStack.slice(0, -1));
      if (onNavigate && previousAdmissionId) {
        onNavigate(previousAdmissionId);
      } else if (onNavigate) {
        onNavigate();
      }
    } else {
      if (onNavigate) {
        onNavigate();
      }
    }
  };

  const onPreviousVisitClick = (visitId) => {
    console.log("🆕 Previous visit clicked:", visitId);
    const currentId = admissionId || patient?.admissionId;
    if (currentId) {
      setNavigationStack(prev => [...prev, currentId]);
    }
    if (onPreviousVisitNav) {
      onPreviousVisitNav(visitId);
    } else if (onNavigate) {
      onNavigate({ type: "previousVisit", admissionId: visitId, openTab: "services" });
    }
    setTimeout(() => setActiveTab("services"), 100);
  };

  const getFullGender = (gender) => {
    if (gender === "M") return "Male";
    if (gender === "F") return "Female";
    return gender || "Not Specified";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12 || 12;
    return `${day} ${month} ${year}\n${hours}:${minutes} ${ampm}`;
  };

  const formatDateOnly = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${day}/${month}/${year} ${hours}:${minutes} ${ampm}`;
  };

  const formatDateForTable = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12 || 12;
    return `${day} ${month}\n${hours}:${minutes} ${ampm}`;
  };

  const getStatusColor = () => {
    const status = patient?.status?.trim();
    if (status === "O") return "#2ecc71";
    if (status === "I") return "#f39c12";
    if (status === "C") return "#e74c3c";
    return "#999";
  };

  const getStatusText = () => {
    const status = patient?.status;
    if (status === "O") return "Open";
    if (status === "I") return "In Progress";
    if (status === "C") return "Closed";
    return "Unknown";
  };

  const getVisitStatusColor = (status) => {
    if (status === "O") return "#2ecc71";
    if (status === "I") return "#f39c12";
    if (status === "C") return "#e74c3c";
    return "#999";
  };

  const getVisitStatusText = (status) => {
    if (status === "O") return "Open";
    if (status === "I") return "In Progress";
    if (status === "C") return "Closed";
    return status || "Unknown";
  };

  const isNewRecord = (dateString) => {
    if (!dateString) return false;
    const recordDate = new Date(dateString);
    const now = new Date();
    const diffMs = now - recordDate;
    const diffMins = diffMs / (1000 * 60);
    return diffMins < 1;
  };

  const formatAmount = (amount) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const calculateAge = (dobString) => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  };

  const formatDateToDDMMMYYYY = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, "0");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const renderBasicTab = () => (
    <ScrollView 
      style={styles.tabContent} 
      showsVerticalScrollIndicator={false} 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2b78c5"]} />}>
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Patient Information</Text>
        <View style={styles.sectionDivider} />
        <View style={styles.infoGrid}>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Patient Name:</Text><Text style={styles.infoValue}>{patient?.patientName || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Patient ID:</Text><Text style={styles.infoValue}>{patient?.patientId || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Gender:</Text><Text style={styles.infoValue}>{getFullGender(patient?.gender)}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Phone Number:</Text><Text style={styles.infoValue}>{patient?.phoneNo || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Date of Birth:</Text><Text style={styles.infoValue}>{formatDateToDDMMMYYYY(patient?.dob)}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Age:</Text><Text style={styles.infoValue}>{patient?.dob ? `${calculateAge(patient.dob)} years` : (patient?.age ? `${patient.age} years` : "N/A")}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Blood Group:</Text><Text style={styles.infoValue}>{patient?.bloodGroup || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Email:</Text><Text style={styles.infoValue}>{patient?.email || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Address:</Text><Text style={[styles.infoValue, styles.addressValue]}>{patient?.address || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Registration Date:</Text><Text style={styles.infoValue}>{formatDateTime(patient?.registrationDate)}</Text></View>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Current Admission</Text>
          {!isClosed && patient?.status !== "No Active Admission" && (
            areAllServicesCompleted() && services.length > 0 ? (
              <TouchableOpacity style={styles.closeStatusBtn} onPress={showCloseOptions}>
                <Ionicons name="checkmark-done-circle-outline" size={18} color="#fff" />
                <Text style={styles.closeStatusBtnText}>Close Case</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.closeStatusBtnDisabled} disabled>
                <Ionicons name="lock-closed-outline" size={18} color="#999" />
                <Text style={styles.closeStatusBtnTextDisabled}>Close Case</Text>
              </TouchableOpacity>
            )
          )}
        </View>
        <View style={styles.sectionDivider} />
        <View style={styles.infoGrid}>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Admission ID:</Text><Text style={styles.infoValue}>{patient?.admissionId || admissionId || "N/A"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Admit Date & Time:</Text><Text style={styles.infoValue}>{formatDateTime(patient?.admitDate)}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Complaint:</Text><Text style={styles.infoValue}>{patient?.complaint || "No complaint"}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Status:</Text><Text style={[styles.infoValue, { color: getStatusColor(), fontWeight: "bold" }]}>{getStatusText()}</Text></View>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Previous Visits</Text>
        <View style={styles.sectionDivider} />
        {loadingVisits ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#2b78c5" />
            <Text style={styles.loadingText}>Loading previous visits...</Text>
          </View>
        ) : previousVisits.length === 0 ? (
          <View style={styles.emptyVisitsContainer}>
            <Text style={styles.emptyVisitsText}>No previous visits found</Text>
          </View>
        ) : (
          previousVisits.map((visit, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.visitItem}
              activeOpacity={0.7}
              onPress={() => onPreviousVisitClick(visit.admissionId)}>
              <View style={styles.visitHeaderRow}>
                <Text style={styles.visitDate}>Admit Date: {formatDateTime(visit.admitDate)}</Text>
                <View style={[styles.visitStatusBadge, { backgroundColor: getVisitStatusColor(visit.status) + '20' }]}>
                  <View style={[styles.visitStatusDot, { backgroundColor: getVisitStatusColor(visit.status) }]} />
                  <Text style={[styles.visitStatusText, { color: getVisitStatusColor(visit.status) }]}>
                    {getVisitStatusText(visit.status)}
                  </Text>
                </View>
              </View>
              
              <View style={styles.visitDetailRow}>
                <Text style={styles.visitDetailLabel}>Complainant:</Text>
                <Text style={styles.visitDetailValue}>{visit.complaint || "No complaint"}</Text>
              </View>
              
              <View style={styles.visitDetailRow}>
                <Text style={styles.visitDetailLabel}>Admission ID:</Text>
                <Text style={styles.visitDetailValue}>{visit.admissionId}</Text>
              </View>
              
             {visit.dischargeDate && visit.dischargeDate !== "N/A" && visit.dischargeDate !== null && (
              <View style={styles.visitDetailRow}>
                <Text style={styles.visitDetailLabel}>Discharge Date:</Text>
                <Text style={styles.visitDetailValue}>{formatDateTime(visit.dischargeDate)}</Text>
              </View>
            )}
              
              {index < previousVisits.length - 1 && <View style={styles.visitSeparator} />}
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );

  const renderVitalsTab = () => (
    <ScrollView 
      style={styles.vitalsTabContainer} 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshVitalsOnly} colors={["#2b78c5"]} />} 
      showsVerticalScrollIndicator={false}>
      {vitals.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="fitness-outline" size={60} color="#ccc" />
          <Text style={styles.emptyText}>No vitals recorded yet</Text>
          <Text style={styles.emptySubText}>Tap + button to record</Text>
        </View>
      ) : (
        vitals.map((item, index) => {
          const newRecord = isNewRecord(item.date);
          const { date, time } = formatVitalDateTime(item.date);
          return (
            <View key={index} style={[styles.vitalCard, newRecord && styles.newVitalCard]}>
              <View style={styles.vitalCardHeader}>
                <View style={styles.dateTimeContainer}>
                  <Ionicons name="calendar-outline" size={16} color="#2b78c5" />
                  <Text style={styles.vitalDate}>{date}</Text>
                  <Text style={styles.vitalTime}>{time}</Text>
                </View>
                <View style={styles.recordedByContainer}>
                  <Ionicons name="person-outline" size={14} color="#666" />
                  <Text style={styles.recordedByText}>Recorded by: {getEmployeeName(item.recordedBy)}</Text>
                </View>
                {!isClosed && (
                  <TouchableOpacity 
                    onPress={() => deleteVital(item)} 
                    style={styles.deleteVitalBtn}>
                    <Ionicons name="trash-outline" size={18} color="#e74c3c" />
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.cardDivider} />
              <View style={styles.vitalsGrid}>
                <View style={styles.vitalItem}>
                  <View style={[styles.vitalIconBg, { backgroundColor: '#ffe8e8' }]}>
                    <Ionicons name="thermometer-outline" size={22} color="#e74c3c" />
                  </View>
                  <View style={styles.vitalInfo}>
                    <Text style={styles.vitalLabel}>Temperature</Text>
                    <Text style={styles.vitalValue}>{item.temperature || '-'}°F</Text>
                  </View>
                </View>
                <View style={styles.vitalItem}>
                  <View style={[styles.vitalIconBg, { backgroundColor: '#e8f5e9' }]}>
                    <Ionicons name="fitness-outline" size={22} color="#2ecc71" />
                  </View>
                  <View style={styles.vitalInfo}>
                    <Text style={styles.vitalLabel}>Weight</Text>
                    <Text style={styles.vitalValue}>{item.weight || '-'} kg</Text>
                  </View>
                </View>
                <View style={styles.vitalItem}>
                  <View style={[styles.vitalIconBg, { backgroundColor: '#e3f2fd' }]}>
                    <Ionicons name="heart-outline" size={22} color="#3498db" />
                  </View>
                  <View style={styles.vitalInfo}>
                    <Text style={styles.vitalLabel}>BP</Text>
                    <Text style={styles.vitalValue}>{formatBP(item)} mmHg</Text>
                  </View>
                </View>
                <View style={styles.vitalItem}>
                  <View style={[styles.vitalIconBg, { backgroundColor: '#f3e5f5' }]}>
                    <Ionicons name="pulse-outline" size={22} color="#9b59b6" />
                  </View>
                  <View style={styles.vitalInfo}>
                    <Text style={styles.vitalLabel}>Pulse</Text>
                    <Text style={styles.vitalValue}>{item.pulse || '-'} bpm</Text>
                  </View>
                </View>
              </View>
              {newRecord && (
                <View style={styles.newBadge}>
                  <Text style={styles.newBadgeText}>NEW</Text>
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );

  const renderServicesTab = () => (
    <ScrollView 
      style={styles.tabContent} 
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshServicesOnly} colors={["#2b78c5"]} />}>
      {services.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="medkit-outline" size={60} color="#ccc" />
          <Text style={styles.emptyText}>No services available</Text>
          <Text style={styles.emptySubText}>Tap + button to add</Text>
        </View>
      ) : (
        <>
          <View style={styles.servicesTable}>
            <View style={styles.servicesTableHeader}>
              <Text style={[styles.servicesHeaderText, styles.servicesColSlNo]}>S.No</Text>
              <Text style={[styles.servicesHeaderText, styles.servicesColService]}>Service Name</Text>
              <Text style={[styles.servicesHeaderText, styles.servicesColDate]}>Date</Text>
              <Text style={[styles.servicesHeaderText, styles.servicesColQty]}>Qty</Text>
              <Text style={[styles.servicesHeaderText, styles.servicesColAmount]}>Amount</Text>
              <Text style={[styles.servicesHeaderText, styles.servicesColAction]}>Action</Text>
            </View>

            {services.map((item, i) => {
              const newRecord = isNewRecord(item.date);
              const hasReport = item.reportPath;
              const isCompleted = item.serviceStatus === "C";
              
              return (
                <View key={i} style={[styles.servicesTableRow, newRecord && styles.newServiceRow]}>
                  <Text style={[styles.servicesTableCell, styles.servicesColSlNo]}>{i + 1}</Text>
                  <Text style={[styles.servicesTableCell, styles.servicesColService]} numberOfLines={2}>
                    {item.serviceName}
                  </Text>
                  <Text style={[styles.servicesTableCell, styles.servicesColDate]}>
                    {formatDateForTable(item.date)}
                  </Text>
                  <Text style={[styles.servicesTableCell, styles.servicesColQty]}>
                    {item.quantity}
                  </Text>
                  <Text style={[styles.servicesTableCell, styles.servicesColAmount]}>
                    {formatAmount(item.amount)}
                  </Text>
                  
                  <View style={styles.actionContainer}>
                    {isCompleted ? (
                      hasReport ? (
                        <TouchableOpacity style={styles.viewOnlyBtn} onPress={() => viewDocument(item)}>
                          <Ionicons name="document-text" size={12} color="#2b78c5" />
                          <Text style={styles.viewOnlyBtnText}>View</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.completedBadge}>
                          <Ionicons name="checkmark-circle" size={12} color="#2ecc71" />
                          <Text style={styles.completedBadgeText}>Done</Text>
                        </View>
                      )
                    ) : (
                      <View style={styles.twoButtonsContainer}>
                        <TouchableOpacity 
                          style={[styles.uploadBtn, isClosed && styles.disabledBtn]}
                          onPress={() => !isClosed && uploadDocument(item.admissionServiceDetailSlNo, item.serviceName)}
                          disabled={isClosed}>
                          <Ionicons name="cloud-upload" size={12} color={isClosed ? "#999" : "#fff"} />
                          <Text style={[styles.uploadBtnText, isClosed && styles.disabledBtnText]}>Upload</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                          style={[styles.completeBtn, isClosed && styles.disabledBtn]}
                          onPress={() => !isClosed && markServiceCompleted(item.admissionServiceDetailSlNo)}
                          disabled={isClosed}>
                          <Ionicons name="checkmark-circle-outline" size={12} color={isClosed ? "#999" : "#fff"} />
                          <Text style={[styles.completeBtnText, isClosed && styles.disabledBtnText]}>Complete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    {!isClosed && !isCompleted && (
                      <TouchableOpacity 
                        style={styles.deleteServiceBtn}
                        onPress={() => deleteService(item.admissionServiceDetailSlNo, item.serviceName)}>
                        <Ionicons name="trash-outline" size={14} color="#e74c3c" />
                        <Text style={styles.deleteServiceBtnText}>Delete</Text>
                      </TouchableOpacity>
                    )}
                    
                    <View style={styles.statusBelow}>
                      {isCompleted ? (
                        <Text style={styles.completedText}>✓ Completed</Text>
                      ) : (
                        <Text style={styles.pendingText}>⏳ Pending</Text>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
          
          <View style={styles.totalFooter}>
            <Text style={styles.totalLabel}>Total Amount:</Text>
            <Text style={styles.totalValue}>
              {formatAmount(services.reduce((sum, item) => sum + (item.amount || 0), 0))}
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
  
const renderDocumentsTab = () => (
  <FlatList
    data={documents}
    keyExtractor={(item, index) => index.toString()}
    contentContainerStyle={{ paddingBottom: 20, paddingTop: 10 }}
    refreshControl={
      <RefreshControl 
        refreshing={refreshing} 
        onRefresh={refreshDocumentsOnly} 
        colors={["#2b78c5"]} 
      />
    }
    ListEmptyComponent={
      <View style={styles.emptyContainer}>
        <Ionicons name="document-outline" size={60} color="#ccc" />
        <Text style={styles.emptyText}>No documents uploaded yet</Text>
        <Text style={styles.emptySubText}>Upload reports from Services tab</Text>
      </View>
    }
    renderItem={({ item }) => (
      <View style={styles.documentCard}>
        <View style={styles.documentIcon}>
          <Ionicons name="document-text" size={30} color="#2b78c5" />
        </View>
        <View style={styles.documentInfo}>
          <Text style={styles.documentName}>{item.serviceName || 'Document'}</Text>
          <Text style={styles.documentDate}>{formatDate(item.serviceDate)}</Text>
          <Text style={styles.documentType}>
            {item.reportPath?.endsWith('.pdf') ? 'PDF' : 
             item.reportPath?.endsWith('.jpg') || item.reportPath?.endsWith('.jpeg') ? 'JPEG' :
             item.reportPath?.endsWith('.png') ? 'PNG' :
             item.reportPath?.endsWith('.doc') || item.reportPath?.endsWith('.docx') ? 'WORD' : 'FILE'}
          </Text>
        </View>
        <View style={styles.documentActions}>
          <TouchableOpacity style={styles.documentDownloadBtn} onPress={() => viewDocument(item)}>
            <Ionicons name="download-outline" size={22} color="#2b78c5" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.documentDeleteBtn} onPress={() => deleteDocument(item)}>
            <Ionicons name="trash-outline" size={22} color="#e74c3c" />
          </TouchableOpacity>
        </View>
      </View>
    )}
  />
);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2b78c5" />
        <Text style={{ marginTop: 10 }}>Loading patient details...</Text>
      </View>
    );
  }

  if (!patient) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={60} color="#e74c3c" />
        <Text style={{ marginTop: 10 }}>Patient not found</Text>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const displayAdmissionId = admissionId || patient?.admissionId || "N/A";

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2b78c5" barStyle="light-content" />

      <View style={styles.headerRow}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Details</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* ✅ Updated Banner with Photo and Edit Icon */}
      <View style={styles.banner}>
        <View style={styles.bannerRow}>
          <View style={styles.bannerInfo}>
            <Text style={styles.name}>👤 Name: {patient.patientName}</Text>
            <Text style={styles.admissionIdText}>🆔 Admission ID: {displayAdmissionId}</Text>
            <Text style={{ color: getStatusColor(), marginTop: 5 }}>Current Status: {getStatusText()}</Text>
          </View>
          <TouchableOpacity onPress={selectNewPhoto} activeOpacity={0.8}>
            <View style={styles.photoContainer}>
              {patientPhoto ? (
                <Image 
                  source={{ uri: `${BASE_URL}${patientPhoto}` }}
                  style={styles.patientPhoto}
                  onError={() => console.log('Failed to load image')}
                />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="person-circle-outline" size={50} color="#ccc" />
                </View>
              )}
              <View style={styles.editIconOverlay}>
                <Ionicons name="camera" size={16} color="#fff" />
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab("basic")}><Text style={[styles.tabText, activeTab === "basic" && styles.activeTabText]}>Basic</Text>{activeTab === "basic" && <View style={styles.activeIndicator} />}</TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab("vitals")}><Text style={[styles.tabText, activeTab === "vitals" && styles.activeTabText]}>Vitals</Text>{activeTab === "vitals" && <View style={styles.activeIndicator} />}</TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab("services")}><Text style={[styles.tabText, activeTab === "services" && styles.activeTabText]}>Services</Text>{activeTab === "services" && <View style={styles.activeIndicator} />}</TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => setActiveTab("documents")}><Text style={[styles.tabText, activeTab === "documents" && styles.activeTabText]}>Documents</Text>{activeTab === "documents" && <View style={styles.activeIndicator} />}</TouchableOpacity>
      </View>

      {activeTab === "basic" && renderBasicTab()}
      {activeTab === "vitals" && renderVitalsTab()}
      {activeTab === "services" && renderServicesTab()}
      {activeTab === "documents" && renderDocumentsTab()}

      {activeTab === "vitals" && patient?.admissionId && patient.admissionId !== "N/A" && !isClosed && (
        <TouchableOpacity style={styles.fab} onPress={() => setVitalsModalVisible(true)} activeOpacity={0.8}>
          <Ionicons name="fitness-outline" size={28} color="#fff" />
          <Text style={styles.fabText}>Add</Text>
        </TouchableOpacity>
      )}

      {activeTab === "services" && patient?.admissionId && patient.admissionId !== "N/A" && !isClosed && (
        <TouchableOpacity style={styles.fab} onPress={() => setServicesModalVisible(true)} activeOpacity={0.8}>
          <Ionicons name="medkit-outline" size={28} color="#fff" />
          <Text style={styles.fabText}>Add</Text>
        </TouchableOpacity>
      )}

      {uploading && (
        <View style={styles.uploadingOverlay}>
          <ActivityIndicator size="large" color="#2b78c5" />
          <Text style={styles.uploadingText}>Uploading document...</Text>
        </View>
      )}

      {/* ✅ Photo Update Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={photoModalVisible}
        onRequestClose={() => {
          setPhotoModalVisible(false);
          setSelectedPhoto(null);
        }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalView}>
            <View style={styles.modalHeader}>
              <Ionicons name="camera" size={28} color="#2b78c5" />
              <Text style={styles.modalTitle}>Update Patient Photo</Text>
            </View>
            
            {selectedPhoto && (
              <View style={styles.photoPreviewContainer}>
                <Image 
                  source={{ uri: selectedPhoto.uri }}
                  style={styles.photoPreviewImage}
                />
              </View>
            )}
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => {
                  setPhotoModalVisible(false);
                  setSelectedPhoto(null);
                }}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton} 
                onPress={uploadUpdatedPhoto}
                disabled={updatingPhoto}>
                {updatingPhoto ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.saveButtonText}>Upload</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Vitals Modal */}
      <Modal animationType="slide" transparent={true} visible={vitalsModalVisible} onRequestClose={() => {
        setVitalsModalVisible(false);
        setSelectedEmployee(null);
        setShowEmployeeModalDropdown(false);
        setNewVitals({ temperature: '', weight: '', systolicBP: '', diastolicBP: '', pulse: '' });
      }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalView}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}><Ionicons name="fitness-outline" size={28} color="#2b78c5" /><Text style={styles.modalTitle}>Add New Vitals</Text></View>
              <Text style={styles.modalSubtitle}>Patient: {patient?.patientName}</Text>
              <View style={styles.modalInputGroup}><Ionicons name="thermometer-outline" size={20} color="#e74c3c" /><TextInput style={styles.modalInput} placeholder="Temperature (°F)" keyboardType="decimal-pad" value={newVitals.temperature} onChangeText={(text) => setNewVitals({...newVitals, temperature: text})} /></View>
              <View style={styles.modalInputGroup}><Ionicons name="fitness-outline" size={20} color="#2ecc71" /><TextInput style={styles.modalInput} placeholder="Weight (kg)" keyboardType="decimal-pad" value={newVitals.weight} onChangeText={(text) => setNewVitals({...newVitals, weight: text})} /></View>
              <View style={styles.bpRow}>
                <View style={[styles.modalInputGroup, { flex: 1 }]}><Ionicons name="heart-outline" size={20} color="#e74c3c" /><TextInput style={styles.modalInput} placeholder="SysBP(mm)" keyboardType="numeric" value={newVitals.systolicBP} onChangeText={(text) => setNewVitals({...newVitals, systolicBP: text})} /></View>
                <Text style={styles.bpSeparator}>/</Text>
                <View style={[styles.modalInputGroup, { flex: 1 }]}><Ionicons name="heart-outline" size={20} color="#e74c3c" /><TextInput style={styles.modalInput} placeholder="DiaBP(Hg)" keyboardType="numeric" value={newVitals.diastolicBP} onChangeText={(text) => setNewVitals({...newVitals, diastolicBP: text})} /></View>
              </View>
              <View style={styles.modalInputGroup}><Ionicons name="pulse-outline" size={20} color="#9b59b6" /><TextInput style={styles.modalInput} placeholder="Pulse (bpm)" keyboardType="numeric" value={newVitals.pulse} onChangeText={(text) => setNewVitals({...newVitals, pulse: text})} /></View>
              <Text style={styles.inputLabel}>Recorded By *</Text>
              <TouchableOpacity style={styles.modalInputGroup} onPress={() => setShowEmployeeModalDropdown(!showEmployeeModalDropdown)}>
                <Ionicons name="person-outline" size={20} color="#2b78c5" />
                <Text style={[styles.modalInput, { color: selectedEmployee ? '#333' : '#999' }]}>{selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.role})` : "Select Employee"}</Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
              {showEmployeeModalDropdown && employees.length > 0 && (
                <View style={styles.employeeDropdownList}>
                  <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 200 }}>
                    {employees.map((emp) => (
                      <TouchableOpacity key={emp.id} style={styles.employeeDropdownItem} onPress={() => { setSelectedEmployee(emp); setShowEmployeeModalDropdown(false); }}>
                        <Ionicons name="person-circle-outline" size={20} color="#2b78c5" />
                        <View style={{ flex: 1 }}><Text style={styles.employeeName}>{emp.name}</Text><Text style={styles.employeeRole}>{emp.role}</Text></View>
                        {selectedEmployee?.id === emp.id && <Ionicons name="checkmark-circle" size={20} color="#2ecc71" />}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { setVitalsModalVisible(false); setSelectedEmployee(null); setShowEmployeeModalDropdown(false); setNewVitals({ temperature: '', weight: '', systolicBP: '', diastolicBP: '', pulse: '' }); }}><Text style={styles.cancelButtonText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleAddVitals} disabled={submittingVitals}>{submittingVitals ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveButtonText}>Save</Text>}</TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Services Modal */}
      <Modal animationType="slide" transparent={true} visible={servicesModalVisible} onRequestClose={() => setServicesModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalView}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              <View style={styles.modalHeader}><Ionicons name="medkit-outline" size={28} color="#2b78c5" /><Text style={styles.modalTitle}>Add New Service</Text></View>
              <Text style={styles.modalSubtitle}>Patient: {patient?.patientName}</Text>
              <Text style={styles.inputLabel}>Service Category</Text>
              <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowGroupDropdown(!showGroupDropdown)}><Ionicons name="folder-outline" size={20} color="#2b78c5" /><Text style={styles.dropdownButtonText}>{newService.serviceGroupName || "Select Service Category"}</Text><Ionicons name="chevron-down" size={20} color="#666" /></TouchableOpacity>
              {showGroupDropdown && (<ScrollView style={styles.dropdownList} nestedScrollEnabled={true}>{serviceGroups.map((item) => (<TouchableOpacity key={item.serviceGroupId} style={styles.dropdownItem} onPress={() => selectGroup(item)}><Ionicons name="folder-outline" size={18} color="#2b78c5" /><Text style={styles.dropdownItemName}>{item.serviceGroupName}</Text></TouchableOpacity>))}</ScrollView>)}
              {newService.serviceGroupId !== '' && (<><Text style={styles.inputLabel}>Service Name</Text><TouchableOpacity style={styles.dropdownButton} onPress={() => setShowItemDropdown(!showItemDropdown)}><Ionicons name="medkit-outline" size={20} color="#2b78c5" /><Text style={styles.dropdownButtonText}>{newService.serviceName || "Select Service"}</Text><Ionicons name="chevron-down" size={20} color="#666" /></TouchableOpacity>{showItemDropdown && (<ScrollView style={styles.dropdownList} nestedScrollEnabled={true}>{filteredItems.map((item) => (<TouchableOpacity key={item.serviceItemId} style={styles.dropdownItem} onPress={() => selectItem(item)}><View style={styles.dropdownItemLeft}><Text style={styles.dropdownItemName}>{item.serviceName}</Text><Text style={styles.dropdownItemPrice}>₹{item.amount}</Text></View></TouchableOpacity>))}</ScrollView>)}</>)}
              <Text style={styles.inputLabel}>Quantity</Text>
              <View style={styles.modalInputGroup}><Ionicons name="cube-outline" size={20} color="#2ecc71" /><TextInput style={styles.modalInput} placeholder="Enter quantity" placeholderTextColor="#999" keyboardType="numeric" value={newService.quantity} onChangeText={updateQuantity} /></View>
              <Text style={styles.inputLabel}>Unit Price (₹)</Text>
              <View style={[styles.modalInputGroup, { backgroundColor: "#f0f0f0" }]}><Ionicons name="cash-outline" size={20} color="#f39c12" /><TextInput style={styles.modalInput} placeholder="Unit Price" placeholderTextColor="#999" value={newService.unitPrice ? `₹${newService.unitPrice}` : ''} editable={false} /></View>
              <Text style={styles.inputLabel}>Extra Charge (₹)</Text>
              <View style={styles.modalInputGroup}><Ionicons name="add-circle-outline" size={20} color="#e74c3c" /><TextInput style={styles.modalInput} placeholder="Extra charge (if any)" placeholderTextColor="#999" keyboardType="decimal-pad" value={newService.extraCharge} onChangeText={updateExtraCharge} /></View>
              <Text style={styles.inputLabel}>Total Amount (₹)</Text>
              <View style={[styles.modalInputGroup, { backgroundColor: "#e8f5e9" }]}><Ionicons name="calculator-outline" size={20} color="#4CAF50" /><TextInput style={styles.modalInput} placeholder="Total Amount" placeholderTextColor="#999" value={newService.totalAmount ? `₹${newService.totalAmount}` : ''} editable={false} /></View>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { setServicesModalVisible(false); setNewService({ serviceGroupId: '', serviceGroupName: '', serviceItemId: '', serviceName: '', quantity: '1', unitPrice: '', extraCharge: '0', totalAmount: '' }); setFilteredItems([]); }}><Text style={styles.cancelButtonText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleAddService} disabled={submittingService}>{submittingService ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveButtonText}>Add Service</Text>}</TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f2f2f2" },
  headerRow: {
    backgroundColor: "#2b78c5",
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  headerPlaceholder: {
    width: 34,
  },
  banner: { backgroundColor: "#fff", padding: 15, borderBottomWidth: 1, borderBottomColor: "#eee" },
  bannerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bannerInfo: {
    flex: 1,
  },
  name: { fontSize: 18, fontWeight: "bold", color: "#333" },
  admissionIdText: { fontSize: 14, fontWeight: "bold", color: '#666', marginTop: 4 },
  photoContainer: {
  width: 70,
  height: 70,
  borderRadius: 40,
  backgroundColor: '#f0f0f0',
  overflow: 'visible',
  alignItems: 'center',
  justifyContent: 'center',
  marginLeft: 10,
  borderWidth: 1,
  borderColor: '#ddd',
  position: 'relative',
},
  patientPhoto: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
 
  editIconOverlay: {
  position: 'absolute',
  bottom: -5,
  right: -5,
  backgroundColor: '#2b78c5',
  borderRadius: 25,
  width: 32,
  height: 32,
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
  photoPreviewContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  photoPreviewImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    resizeMode: 'cover',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  tabs: { flexDirection: "row", backgroundColor: "#fff", elevation: 2, },
  tab: { flex: 1, alignItems: "center", paddingVertical: 14, position: "relative" },
  tabText: { fontSize: 14, color: "#666", fontWeight: "500" },
  activeTabText: { color: "#2b78c5", fontWeight: "bold" },
  activeIndicator: { position: "absolute", bottom: 0, left: 0, right: 0, height: 3, backgroundColor: "#2b78c5" },
  tabContent: { flex: 1, padding: 12 },
  
  sectionCard: { backgroundColor: "#fff", borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "bold", color: "#333", marginBottom: 8 },
  sectionDivider: { height: 1, backgroundColor: "#e0e0e0", marginBottom: 16 },
  sectionHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  closeStatusBtn: { flexDirection: "row", alignItems: "center", backgroundColor: "#2ecc71", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 4 },
  closeStatusBtnText: { color: "#fff", fontSize: 12, fontWeight: "500" },
  closeStatusBtnDisabled: { flexDirection: "row", alignItems: "center", backgroundColor: "#ccc", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 4, opacity: 0.7 },
  closeStatusBtnTextDisabled: { color: "#666", fontSize: 12, fontWeight: "500" },
  infoGrid: { gap: 12 },
  infoRow: { flexDirection: "row", alignItems: "flex-start", flexWrap: "wrap" },
  infoLabel: { fontSize: 14, color: "#666", width: 110, fontWeight: "500" },
  infoValue: { fontSize: 14, color: "#333", flex: 1, fontWeight: "400" },
  addressValue: { lineHeight: 20 },
  
  visitItem: { marginBottom: 16 },
  visitHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  visitDate: { fontSize: 14, fontWeight: "600", color: "#2b78c5" },
  visitStatusBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  visitStatusDot: { width: 6, height: 6, borderRadius: 3 },
  visitStatusText: { fontSize: 11, fontWeight: "500" },
  visitDetailRow: { flexDirection: "row", alignItems: "center", marginBottom: 6, paddingLeft: 4 },
  visitDetailLabel: { fontSize: 13, color: "#666", width: 95 },
  visitDetailValue: { fontSize: 13, color: "#333", flex: 1 },
  visitSeparator: { height: 1, backgroundColor: "#f0f0f0", marginVertical: 12 },
  loadingContainer: { padding: 20, alignItems: "center" },
  loadingText: { marginTop: 8, fontSize: 12, color: "#666" },
  emptyVisitsContainer: { alignItems: "center", padding: 20 },
  emptyVisitsText: { fontSize: 14, color: "#999" },
  
  vitalsTabContainer: { flex: 1, backgroundColor: "#f5f5f5", padding: 12 },
  vitalCard: { backgroundColor: "#fff", borderRadius: 16, marginBottom: 16, padding: 16, elevation: 3, position: 'relative' },
  newVitalCard: { borderWidth: 2, borderColor: "#2ecc71", backgroundColor: "#f0fff4" },
  vitalCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  dateTimeContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  vitalDate: { fontSize: 14, fontWeight: '600', color: '#333' },
  vitalTime: { fontSize: 13, color: '#666', marginLeft: 4 },
  recordedByContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f0f0f0', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  recordedByText: { fontSize: 11, color: '#666', fontWeight: '500' },
  deleteVitalBtn: {
    padding: 5,
    marginLeft: 10,
  },
  cardDivider: { height: 1, backgroundColor: '#eee', marginBottom: 16 },
  vitalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  vitalItem: { flexDirection: 'row', alignItems: 'center', width: '45%', gap: 12 },
  vitalIconBg: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  vitalInfo: { flex: 1 },
  vitalLabel: { fontSize: 11, color: '#999', marginBottom: 2 },
  vitalValue: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  newBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: '#2ecc71', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  newBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  servicesTable: { backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", elevation: 2, marginBottom: 15 },
  servicesTableHeader: { flexDirection: "row", backgroundColor: "#2b78c5", paddingVertical: 10, paddingHorizontal: 6, flexWrap: "wrap" },
  servicesHeaderText: { color: "#fff", fontWeight: "bold", fontSize: 9, textAlign: "center" },
  servicesColSlNo: { width: 35, textAlign: "center" },
  servicesColService: { width: 85, textAlign: "left", paddingLeft: 4 },
  servicesColDate: { width: 70, textAlign: "center", fontSize: 8 },
  servicesColQty: { width: 35, textAlign: "center" },
  servicesColAmount: { width: 55, textAlign: "right", paddingRight: 4 },
  servicesColAction: { width: 85, textAlign: "center" },
  servicesTableRow: { flexDirection: "row", paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: "#f0f0f0", alignItems: "center", backgroundColor: "#fff", minHeight: 65, flexWrap: "wrap" },
  newServiceRow: { backgroundColor: "#e8f5e9" },
  servicesTableCell: { fontSize: 9, color: "#333" },

  actionContainer: { width: 85, alignItems: "center" },
  twoButtonsContainer: { 
    flexDirection: "column", 
    alignItems: "center", 
    gap: 4,
    width: "100%",
  },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f39c12",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
    width: "95%",
    justifyContent: "center",
  },
  uploadBtnText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "500",
  },
  completeBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2ecc71",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
    width: "95%",
    justifyContent: "center",
  },
  completeBtnText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "500",
  },
  viewOnlyBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f0fe",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 3,
    borderWidth: 1,
    borderColor: "#2b78c5",
  },
  viewOnlyBtnText: {
    color: "#2b78c5",
    fontSize: 9,
    fontWeight: "500",
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f5e9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 3,
  },
  completedBadgeText: {
    color: "#2ecc71",
    fontSize: 9,
    fontWeight: "500",
  },
  deleteServiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fee8e8",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 3,
    marginTop: 4,
  },
  deleteServiceBtnText: {
    color: "#e74c3c",
    fontSize: 9,
    fontWeight: "500",
  },
  disabledBtn: {
    backgroundColor: "#ccc",
    opacity: 0.6,
  },
  disabledBtnText: {
    color: "#999",
  },
  
  statusBelow: {
    marginTop: 6,
    alignItems: "center",
  },
  completedText: {
    fontSize: 9,
    color: "#2ecc71",
    fontWeight: "500",
  },
  pendingText: {
    fontSize: 9,
    color: "#f39c12",
    fontWeight: "500",
  },

  totalFooter: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', backgroundColor: '#2b78c5', padding: 14, paddingHorizontal: 20, borderRadius: 10, marginBottom: 10, gap: 10 },
  totalLabel: { fontSize: 15, fontWeight: 'bold', color: '#fff' },
  totalValue: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  
  fab: { position: 'absolute', bottom: 20, right: 20, backgroundColor: '#2b78c5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 30, elevation: 8, zIndex: 999 },
  fabText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 10 },
  
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingVertical: 40 },
  emptyText: { fontSize: 16, color: "#999", marginTop: 12 },
  emptySubText: { fontSize: 13, color: "#bbb", marginTop: 5 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  backBtn: { marginTop: 20, backgroundColor: "#2b78c5", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  backBtnText: { color: "#fff", fontWeight: "bold" },
  
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  modalView: { width: "85%", backgroundColor: "#fff", borderRadius: 20, padding: 20, elevation: 5, maxHeight: "90%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 5 },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: "#2b78c5", marginLeft: 8 },
  modalSubtitle: { fontSize: 14, color: "#666", textAlign: "center", marginBottom: 20 },
  modalInputGroup: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ddd", borderRadius: 10, marginBottom: 12, paddingHorizontal: 12, backgroundColor: "#f9f9f9" },
  modalInput: { flex: 1, padding: 12, fontSize: 16 },
  bpRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  bpSeparator: { fontSize: 24, fontWeight: 'bold', color: '#666', paddingHorizontal: 4 },
  modalButtons: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  saveButton: { backgroundColor: "#2b78c5", padding: 12, borderRadius: 10, flex: 1, marginLeft: 8, alignItems: "center" },
  saveButtonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  cancelButton: { backgroundColor: "#e0e0e0", padding: 12, borderRadius: 10, flex: 1, marginRight: 8, alignItems: "center" },
  cancelButtonText: { color: "#333", fontWeight: "bold", fontSize: 16 },
  inputLabel: { fontSize: 13, color: "#666", marginBottom: 4, marginTop: 8, fontWeight: "500" },
  dropdownButton: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, marginBottom: 12, backgroundColor: "#f9f9f9" },
  dropdownButtonText: { flex: 1, marginLeft: 8, fontSize: 15, color: "#333" },
  dropdownList: { maxHeight: 200, borderWidth: 1, borderColor: "#ddd", borderRadius: 10, marginBottom: 12, backgroundColor: "#fff" },
  dropdownItem: { flexDirection: "row", alignItems: "center", padding: 12, borderBottomWidth: 1, borderBottomColor: "#eee" },
  dropdownItemLeft: { flex: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dropdownItemName: { fontSize: 14, color: "#333", flex: 2 },
  dropdownItemPrice: { fontSize: 14, color: "#2b78c5", fontWeight: "bold", textAlign: "right" },
  employeeDropdownList: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 12, maxHeight: 200, elevation: 3 },
  employeeDropdownItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee', gap: 12 },
  employeeName: { fontSize: 14, fontWeight: '500', color: '#333' },
  employeeRole: { fontSize: 11, color: '#666', marginTop: 2 },
  documentCard: { flexDirection: 'row', backgroundColor: '#fff',paddingTop: 10, padding: 15, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#eee', alignItems: 'center', elevation: 2 },
  documentIcon: { width: 50, height: 50, borderRadius: 10, backgroundColor: '#f0f7ff', alignItems: 'center', justifyContent: 'center' },
  documentInfo: { flex: 1, marginLeft: 12 },
  documentName: { fontSize: 15, fontWeight: '600', color: '#333' },
  documentDate: { fontSize: 11, color: '#999', marginTop: 4 },
  documentType: { fontSize: 10, color: '#2b78c5', marginTop: 2, fontWeight: '500' },
  uploadingOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  uploadingText: { color: '#fff', marginTop: 10, fontSize: 16 },
  documentActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  documentDownloadBtn: { padding: 10, backgroundColor: '#e8f0fe', borderRadius: 8 },
  documentDeleteBtn: { padding: 10, backgroundColor: '#fee8e8', borderRadius: 8 },
});