import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StatusBar,
  ActivityIndicator,
  FlatList,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import AppHeader from "./AppHeader";

export default function PatientListScreen({ onNavigate, onBack }) {
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("name");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [sortField, setSortField] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  
  //const API_BASE_URL = "http://192.168.29.197:2923";
  const API_BASE_URL = "http://172.25.125.3:2923";
  //const API_BASE_URL = "http://10.15.230.3:2923";

  const filterOptions = [
    { value: "name", label: "Name" },
    { value: "phone", label: "Phone No" },
    { value: "city", label: "City" },
    { value: "date", label: "Date" },
  ];

  const sortOptions = [
    { value: "name", label: "Name" },
    { value: "patientId", label: "Patient ID" },
    { value: "date", label: "Registration Date" },
  ];

  useEffect(() => {
    fetchAllPatients();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [patients, searchText, selectedFilter, sortField, sortOrder]);

  const fetchAllPatients = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/patient/all/list`);
      
      if (response.data && response.data.length > 0) {
        const uniquePatientsMap = new Map();
        response.data.forEach(patient => {
          if (!uniquePatientsMap.has(patient.patientId)) {
            uniquePatientsMap.set(patient.patientId, patient);
          }
        });
        const uniquePatients = Array.from(uniquePatientsMap.values());
        setPatients(uniquePatients);
      } else {
        setPatients([]);
      }
    } catch (error) {
      console.log("Error fetching patients:", error);
      Alert.alert("Error", "Failed to load patients");
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllPatients();
    setRefreshing(false);
  };

  const applyFiltersAndSort = () => {
    let filtered = [...patients];

    if (searchText.trim()) {
      filtered = filtered.filter(patient => {
        if (selectedFilter === "name") {
          return patient.patientName?.toLowerCase().includes(searchText.toLowerCase());
        } else if (selectedFilter === "phone") {
          return patient.phoneNo?.includes(searchText);
        } else if (selectedFilter === "city") {
          return patient.city?.toLowerCase().includes(searchText.toLowerCase());
        } else if (selectedFilter === "date") {
          return patient.registrationDate === searchText;
        }
        return false;
      });
    }

    filtered.sort((a, b) => {
      let valueA, valueB;
      
      switch(sortField) {
        case "name":
          valueA = (a.patientName || "").toLowerCase();
          valueB = (b.patientName || "").toLowerCase();
          break;
        case "patientId":
          valueA = (a.patientId || "");
          valueB = (b.patientId || "");
          break;
        case "date":
          valueA = new Date(a.registrationDate || 0);
          valueB = new Date(b.registrationDate || 0);
          break;
        default:
          valueA = (a.patientName || "").toLowerCase();
          valueB = (b.patientName || "").toLowerCase();
      }
      
      if (sortOrder === "asc") {
        return valueA > valueB ? 1 : -1;
      } else {
        return valueA < valueB ? 1 : -1;
      }
    });

    setFilteredPatients([...filtered]);
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setShowSortDropdown(false);
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return "swap-vertical";
    return sortOrder === "asc" ? "arrow-up" : "arrow-down";
  };

  const clearFilters = () => {
    setSearchText("");
    setSelectedFilter("name");
    setSortField("name");
    setSortOrder("asc");
  };

  // ✅ FINAL SIMPLE VERSION - Direct navigation with patientId
  const handlePatientPress = (patient) => {
    console.log("📱 Patient clicked:", patient.patientName, patient.patientId);
    
    if (patient && patient.patientId) {
      // Direct navigation - no API call, no admission check
      onNavigate(patient.patientId);
    } else {
      Alert.alert("Info", "Patient ID not found");
    }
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

  const getFilterLabel = (value) => {
    const option = filterOptions.find(opt => opt.value === value);
    return option ? option.label : "Name";
  };

  const getSortFieldLabel = () => {
    const option = sortOptions.find(opt => opt.value === sortField);
    const label = option ? option.label : "Name";
    return `${label} ${sortOrder === "asc" ? "↑" : "↓"}`;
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

      {/* AppHeader Component */}
      <AppHeader 
        title="Patient Details" 
        showBell={false} 
        showLogout={false} 
      />

      <View style={styles.controlsContainer}>
        <View style={styles.filterWrapper}>
          <TouchableOpacity 
            style={styles.filterButton}
            onPress={() => {
              setShowFilterDropdown(!showFilterDropdown);
              setShowSortDropdown(false);
            }}
          >
            <Ionicons name="filter" size={18} color="#2b78c5" />
            <Text style={styles.filterButtonText}>{getFilterLabel(selectedFilter)}</Text>
            <Ionicons name={showFilterDropdown ? "chevron-up" : "chevron-down"} size={16} color="#666" />
          </TouchableOpacity>
          
          {showFilterDropdown && (
            <View style={styles.filterDropdown}>
              {filterOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.filterOption,
                    selectedFilter === option.value && styles.filterOptionActive
                  ]}
                  onPress={() => {
                    setSelectedFilter(option.value);
                    setShowFilterDropdown(false);
                    setSearchText("");
                  }}
                >
                  <Ionicons 
                    name={selectedFilter === option.value ? "checkmark-circle" : "ellipse-outline"} 
                    size={18} 
                    color={selectedFilter === option.value ? "#2b78c5" : "#999"} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    selectedFilter === option.value && styles.filterOptionTextActive
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.searchWrapper}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color="#777" />
            <TextInput
              placeholder={`Search by ${getFilterLabel(selectedFilter)}...`}
              value={searchText}
              onChangeText={setSearchText}
              style={styles.searchInput}
              placeholderTextColor="#999"
            />
            {searchText ? (
              <TouchableOpacity onPress={() => setSearchText("")}>
                <Ionicons name="close-circle" size={18} color="#777" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.sortWrapper}>
          <TouchableOpacity 
            style={styles.sortButton}
            onPress={() => {
              setShowSortDropdown(!showSortDropdown);
              setShowFilterDropdown(false);
            }}
          >
            <Ionicons name={getSortIcon(sortField)} size={18} color="#2b78c5" />
            <Text style={styles.sortButtonText}>{getSortFieldLabel()}</Text>
            <Ionicons name={showSortDropdown ? "chevron-up" : "chevron-down"} size={16} color="#666" />
          </TouchableOpacity>
          
          {showSortDropdown && (
            <View style={styles.sortDropdown}>
              {sortOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.sortOption,
                    sortField === option.value && styles.sortOptionActive
                  ]}
                  onPress={() => handleSort(option.value)}
                >
                  <Ionicons 
                    name={sortField === option.value ? "radio-button-on" : "radio-button-off"} 
                    size={18} 
                    color={sortField === option.value ? "#2b78c5" : "#999"} 
                  />
                  <Text style={[
                    styles.sortOptionText,
                    sortField === option.value && styles.sortOptionTextActive
                  ]}>
                    {option.label}
                  </Text>
                  {sortField === option.value && (
                    <Text style={styles.orderIndicator}>
                      {sortOrder === "asc" ? "↑" : "↓"}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>

      {searchText && (
        <View style={styles.activeFilterContainer}>
          <View style={styles.activeFilterChip}>
            <Ionicons name="filter" size={14} color="#fff" />
            <Text style={styles.activeFilterText}>
              {getFilterLabel(selectedFilter)}: {searchText}
            </Text>
            <TouchableOpacity onPress={() => setSearchText("")}>
              <Ionicons name="close" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {filteredPatients.length} {filteredPatients.length === 1 ? "Patient" : "Patients"} Found
        </Text>
        {(searchText || sortField !== "name" || sortOrder !== "asc") && (
          <TouchableOpacity onPress={clearFilters}>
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
            keyExtractor={(item, index) => `patient_${item.patientId}_${index}`}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  controlsContainer: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#fff",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    alignItems: "center",
  },
  filterWrapper: {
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
  filterButtonText: {
    fontSize: 13,
    color: "#333",
    fontWeight: "500",
  },
  filterDropdown: {
    position: "absolute",
    top: 48,
    left: 0,
    width: 160,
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
    padding: 8,
  },
  filterOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
    borderRadius: 8,
  },
  filterOptionActive: {
    backgroundColor: "#f0f7ff",
  },
  filterOptionText: {
    fontSize: 13,
    color: "#666",
  },
  filterOptionTextActive: {
    color: "#2b78c5",
    fontWeight: "500",
  },
  searchWrapper: {
    flex: 1,
  },
  searchBox: {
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
  sortWrapper: {
    position: "relative",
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
    fontSize: 12,
    color: "#333",
    fontWeight: "500",
  },
  sortDropdown: {
    position: "absolute",
    top: 48,
    right: 0,
    width: 170,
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
    padding: 8,
  },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
    borderRadius: 8,
  },
  sortOptionActive: {
    backgroundColor: "#f0f7ff",
  },
  sortOptionText: {
    fontSize: 13,
    color: "#666",
  },
  sortOptionTextActive: {
    color: "#2b78c5",
    fontWeight: "500",
  },
  orderIndicator: {
    marginLeft: "auto",
    fontSize: 14,
    color: "#2b78c5",
    fontWeight: "bold",
  },
  activeFilterContainer: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  activeFilterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2b78c5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 6,
    alignSelf: "flex-start",
  },
  activeFilterText: {
    color: "#fff",
    fontSize: 12,
  },
  countContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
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
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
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
});