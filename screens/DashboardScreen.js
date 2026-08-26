import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  StatusBar,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  Platform,
  Dimensions,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-chart-kit";
import AppHeader from "./AppHeader";

const screenWidth = Dimensions.get("window").width;

export default function DashboardScreen({ username, onLogout, onNavigate, onUserNameChange }) {
  const [today, setToday] = useState(0);
  const [open, setOpen] = useState(0);
  const [inprogress, setInprogress] = useState(0);
  const [closed, setClosed] = useState(0);
  const [totalPatients, setTotalPatients] = useState(0);
  const [recentAdmissions, setRecentAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [name, setName] = useState("User");
  const [activeNav, setActiveNav] = useState("dashboard");

  // ✅ Bottom Sheet States
  const [showBottomSheet, setShowBottomSheet] = useState(false);
  const [sheetTitle, setSheetTitle] = useState("");
  const [sheetPatients, setSheetPatients] = useState([]);
  const [sheetLoading, setSheetLoading] = useState(false);

  // ✅ Chart States
  const [chartPeriod, setChartPeriod] = useState("week");
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [{ data: [] }]
  });
  const [summaryData, setSummaryData] = useState({
    today: 0,
    week: 0,
    month: 0,
    year: 0
  });

  //const BASE_URL = "http://192.168.29.197:2923";
  const BASE_URL = "http://172.25.125.3:2923";
  //const BASE_URL = "http://10.15.230.3:2923";
  useEffect(() => {
    if (!username) {
      Alert.alert("Error", "Invalid user session");
      return;
    }
    fetchDashboardData();
    fetchRecentAdmissions();
    fetchTotalPatients();
    fetchChartData("week");
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/employeedashboard?userId=${username}`);
      if (res.data && res.data.status === "success") {
        setToday(Number(res.data.todayPatients) || 0);
        setOpen(Number(res.data.open) || 0);
        setInprogress(Number(res.data.inprogress) || 0);
        
        // ✅ Calculate closed count from admission-list API
        try {
          const closedRes = await axios.get(`${BASE_URL}/admission-list?userId=${username}&type=closed`);
          if (closedRes.data && closedRes.data.status === "success") {
            setClosed(closedRes.data.data?.length || 0);
          }
        } catch (closedErr) {
          console.log("Closed count error:", closedErr);
          setClosed(0);
        }
        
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

  // ✅ Fetch recent admissions using admission-list API
  const fetchRecentAdmissions = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/admission-list?userId=${username}&type=default`);
      if (res.data.status === "success" && res.data.data) {
        setRecentAdmissions(res.data.data.slice(0, 5));
      }
    } catch (err) {
      console.log("Recent admissions error:", err);
    }
  };

  const fetchTotalPatients = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/patient/all/list`);
      if (res.data && Array.isArray(res.data)) {
        setTotalPatients(res.data.length);
      } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
        setTotalPatients(res.data.data.length);
      }
    } catch (err) {
      console.log("Total patients error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch chart data
  const fetchChartData = async (period) => {
    try {
      const res = await axios.get(`${BASE_URL}/admission-stats?userId=${username}&period=${period}`);
      if (res.data && res.data.status === "success") {
        setChartData({
          labels: res.data.labels || [],
          datasets: [{ data: res.data.values || [] }]
        });
        setSummaryData({
          today: res.data.today || 0,
          week: res.data.week || 0,
          month: res.data.month || 0,
          year: res.data.year || 0
        });
      }
    } catch (err) {
      console.log("Chart data error:", err);
      // Demo data for testing
      if (period === "day") {
        setChartData({
          labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          datasets: [{ data: [2, 3, 5, 4, 6, 3, 1] }]
        });
      } else if (period === "week") {
        setChartData({
          labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
          datasets: [{ data: [8, 12, 10, 15] }]
        });
      } else if (period === "month") {
        setChartData({
          labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
          datasets: [{ data: [10, 15, 20, 25, 30, 35] }]
        });
      } else if (period === "year") {
        setChartData({
          labels: ["2022", "2023", "2024", "2025", "2026"],
          datasets: [{ data: [45, 52, 48, 55, 60] }]
        });
      }
      setSummaryData({
        today: today,
        week: open + inprogress,
        month: 45,
        year: 120
      });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchDashboardData(),
      fetchRecentAdmissions(),
      fetchTotalPatients(),
      fetchChartData(chartPeriod)
    ]);
    setRefreshing(false);
  };

  // ✅ Function to show bottom sheet with admission list
  const showAdmissionList = async (type, title) => {
    setSheetTitle(title);
    setShowBottomSheet(true);
    setSheetLoading(true);
    
    try {
      let url = "";
      if (type === "today") url = `${BASE_URL}/admission-list?userId=${username}&type=today`;
      else if (type === "open") url = `${BASE_URL}/admission-list?userId=${username}&type=open`;
      else if (type === "inprogress") url = `${BASE_URL}/admission-list?userId=${username}&type=inprogress`;
      else if (type === "closed") url = `${BASE_URL}/admission-list?userId=${username}&type=closed`;
      
      const res = await axios.get(url);
      
      if (res.data && res.data.status === "success") {
        setSheetPatients(res.data.data || []);
      } else {
        setSheetPatients([]);
      }
    } catch (err) {
      console.log("Error fetching admissions:", err);
      setSheetPatients([]);
    } finally {
      setSheetLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const StatCard = ({ title, count, icon, color, onPress }) => (
    <TouchableOpacity style={[styles.statCard, { backgroundColor: color }]} onPress={onPress}>
      <View style={styles.statCardContent}>
        <Ionicons name={icon} size={18} color="#fff" />
        <Text style={styles.statCount}>{count}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
    </TouchableOpacity>
  );

  const SummaryCard = ({ label, value }) => (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2b78c5" barStyle="light-content" />

      <AppHeader 
        title="PatientVault" 
        showBell={false} 
        showLogout={true} 
        onLogout={onLogout}
        userName={name}
        employeeId={username}
        userRole="Doctor"
      />

      {/* Dashboard Title */}
      <View style={styles.pageTitleContainer}>
        <Text style={styles.pageTitle}>Dashboard</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Today's Overview Section */}
        <View style={styles.sectionHeader}>
          <Ionicons name="today-outline" size={18} color="#2b78c5" />
          <Text style={styles.sectionTitle}>Today's Overview</Text>
        </View>

        {/* Stats Cards - 4 in 2 rows - Centered */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <StatCard 
              title="Today" 
              count={today} 
              icon="calendar-outline" 
              color="#3498db"
              onPress={() => showAdmissionList("today", "Today's Admissions")}
            />
            <StatCard 
              title="Open" 
              count={open} 
              icon="enter-outline" 
              color="#0bb20e"
              onPress={() => showAdmissionList("open", "Open Admissions")}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard 
              title="In Progress" 
              count={inprogress} 
              icon="time-outline" 
              color="#f39c12"
              onPress={() => showAdmissionList("inprogress", "In Progress Admissions")}
            />
            <StatCard 
              title="Closed" 
              count={closed} 
              icon="checkmark-circle-outline" 
              color="#e12c2c"
              onPress={() => showAdmissionList("closed", "Closed Admissions")}
            />
          </View>
        </View>

        {/* Total Patients Card */}
        <TouchableOpacity 
          style={styles.totalCard}
          onPress={() => onNavigate && onNavigate("allpatients")}
        >
          <View style={styles.totalCardLeft}>
            <Ionicons name="people-outline" size={24} color="#9b59b6" />
            <View>
              <Text style={styles.totalCardTitle}>Total Patients</Text>
              <Text style={styles.totalCardSubtitle}>Registered in system</Text>
            </View>
          </View>
          <Text style={styles.totalCardCount}>{totalPatients}</Text>
        </TouchableOpacity>

        {/* ✅ Admission Trends Section - NEW */}
        <View style={styles.sectionHeader}>
          <Ionicons name="bar-chart-outline" size={18} color="#2b78c5" />
          <Text style={styles.sectionTitle}>Admission Trends</Text>
        </View>

        {/* Period Toggle Buttons */}
        <View style={styles.periodContainer}>
          <TouchableOpacity 
            style={[styles.periodBtn, chartPeriod === "day" && styles.periodBtnActive]}
            onPress={() => { setChartPeriod("day"); fetchChartData("day"); }}>
            <Text style={[styles.periodBtnText, chartPeriod === "day" && styles.periodBtnTextActive]}>Day</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.periodBtn, chartPeriod === "week" && styles.periodBtnActive]}
            onPress={() => { setChartPeriod("week"); fetchChartData("week"); }}>
            <Text style={[styles.periodBtnText, chartPeriod === "week" && styles.periodBtnTextActive]}>Week</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.periodBtn, chartPeriod === "month" && styles.periodBtnActive]}
            onPress={() => { setChartPeriod("month"); fetchChartData("month"); }}>
            <Text style={[styles.periodBtnText, chartPeriod === "month" && styles.periodBtnTextActive]}>Month</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.periodBtn, chartPeriod === "year" && styles.periodBtnActive]}
            onPress={() => { setChartPeriod("year"); fetchChartData("year"); }}>
            <Text style={[styles.periodBtnText, chartPeriod === "year" && styles.periodBtnTextActive]}>Year</Text>
          </TouchableOpacity>
        </View>

        {/* Line Chart */}
        {chartData.datasets[0].data.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <LineChart
              data={chartData}
              width={Math.max(screenWidth - 40, chartData.labels.length * 60)}
              height={200}
              chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(43, 120, 197, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                style: { borderRadius: 16 },
                propsForDots: {
                  r: "4",
                  strokeWidth: "2",
                  stroke: "#2b78c5"
                }
              }}
              bezier
              style={styles.chart}
            />
          </ScrollView>
        ) : (
          <View style={styles.noChartContainer}>
            <Text style={styles.noChartText}>No data available</Text>
          </View>
        )}

        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <SummaryCard label="Today" value={summaryData.today} />
          <SummaryCard label="This Week" value={summaryData.week} />
          <SummaryCard label="This Month" value={summaryData.month} />
          <SummaryCard label="This Year" value={summaryData.year} />
        </View>

        {/* Recent Admissions Section */}
        <View style={styles.sectionHeader}>
          <Ionicons name="time-outline" size={18} color="#2b78c5" />
          <Text style={styles.sectionTitle}>Recent Admissions</Text>
        </View>

        <View style={styles.recentList}>
          {loading ? (
            <ActivityIndicator size="large" color="#2b78c5" style={styles.loader} />
          ) : recentAdmissions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No recent admissions</Text>
            </View>
          ) : (
            recentAdmissions.map((item, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.recentItem}
                onPress={() => {
                  if (item.patientId && item.id) {
                    onNavigate({
                      patientId: item.patientId,
                      admissionId: item.id,
                      openTab: 'basic'
                    });
                  }
                }}
              >
                {/* Left side - Patient Info */}
                <View style={styles.recentLeft}>
                  <View style={styles.recentIcon}>
                    <Ionicons name="person-circle-outline" size={40} color="#2b78c5" />
                  </View>
                  <View style={styles.recentInfo}>
                    <Text style={styles.recentPatientName}>{item.name}</Text>
                    <Text style={styles.recentComplaint}>{item.complaint || "No complaint"}</Text>
                    <Text style={styles.recentDate}>{formatDate(item.date)}</Text>
                    <View style={styles.recentIdsRow}>
                      <Text style={styles.recentIdText}>Patient ID: {item.patientId}</Text>
                      <Text style={styles.recentIdText}>Admission ID: {item.id}</Text>
                    </View>
                  </View>
                </View>
                
                {/* Right side - Status */}
                <View style={[styles.recentStatus, { backgroundColor: item.status === 'O' ? '#2fca5d' : '#f39c12' }]}>
                  <Text style={styles.recentStatusText}>
                    {item.status === 'O' ? 'Open' : 'In Progress'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom Navigation - Order: Admission, Patients, Dashboard */}
      <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => {
            setActiveNav("admission");
            onNavigate && onNavigate("admissionlist");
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
        
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => {
            setActiveNav("patients");
            onNavigate && onNavigate("allpatients");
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
        
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => {
            setActiveNav("dashboard");
            onNavigate && onNavigate("dashboard");
          }}>
          <Ionicons 
            name="grid-outline" 
            size={24} 
            color={activeNav === "dashboard" ? "#2b78c5" : "#777"} 
          />
          <Text style={[styles.navText, { color: activeNav === "dashboard" ? "#2b78c5" : "#777" }]}>
            Dashboard
          </Text>
        </TouchableOpacity>
      </View>

      {/* ✅ Bottom Sheet Modal */}
      <Modal
        transparent={true}
        visible={showBottomSheet}
        animationType="slide"
        onRequestClose={() => setShowBottomSheet(false)}
      >
        <View style={styles.bottomSheetOverlay}>
          <View style={styles.bottomSheetContainer}>
            <View style={styles.bottomSheetHeader}>
              <Text style={styles.bottomSheetTitle}>
                {sheetTitle} ({sheetPatients.length})
              </Text>
              <TouchableOpacity onPress={() => setShowBottomSheet(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.bottomSheetBody}>
              {sheetLoading ? (
                <ActivityIndicator size="large" color="#2b78c5" style={styles.sheetLoader} />
              ) : sheetPatients.length === 0 ? (
                <View style={styles.emptySheetContainer}>
                  <Text style={styles.emptySheetText}>No admissions found</Text>
                </View>
              ) : (
                sheetPatients.map((item, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.sheetItem}
                    onPress={() => {
                      setShowBottomSheet(false);
                      if (item.patientId && item.id) {
                        onNavigate({
                          patientId: item.patientId,
                          admissionId: item.id,
                          openTab: 'basic'
                        });
                      }
                    }}
                  >
                    <View style={styles.sheetItemLeft}>
                      <Text style={styles.sheetItemNumber}>{index + 1}</Text>
                      <View style={styles.sheetItemInfo}>
                        <Text style={styles.sheetItemName}>{item.name}</Text>
                        <Text style={styles.sheetItemComplaint}>{item.complaint || 'No complaint'}</Text>
                        <Text style={styles.sheetItemDate}>{formatDate(item.date)}</Text>
                        <View style={styles.recentIdsRow}>
                          <Text style={styles.sheetItemId}>ID: {item.patientId}</Text>
                          <Text style={styles.sheetItemId}>Adm: {item.id}</Text>
                        </View>
                      </View>
                    </View>
                    <View style={[styles.sheetStatus, { 
                      backgroundColor: item.status === 'O' ? '#2ecc71' : (item.status === 'I' ? '#f39c12' : '#e74c3c') 
                    }]}>
                      <Text style={styles.sheetStatusText}>
                        {item.status === 'O' ? 'Open' : (item.status === 'I' ? 'In Progress' : 'Closed')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    paddingBottom: 20,
  },
  pageTitleContainer: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 5,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  statsContainer: {
    alignItems: "center",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginBottom: 12,
  },
  statCard: {
    width: 100,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statCardContent: {
    alignItems: "center",
  },
  statCount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 4,
  },
  statTitle: {
    fontSize: 10,
    color: "rgba(255,255,255,0.9)",
    marginTop: 2,
  },
  totalCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 15,
    padding: 14,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  totalCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  totalCardTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  totalCardSubtitle: {
    fontSize: 11,
    color: "#666",
  },
  totalCardCount: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#9b59b6",
  },
  // ✅ Chart Styles
  periodContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 10,
    padding: 8,
    borderRadius: 12,
    gap: 8,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#f0f0f0",
  },
  periodBtnActive: {
    backgroundColor: "#2b78c5",
  },
  periodBtnText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  periodBtnTextActive: {
    color: "#fff",
  },
  chart: {
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 10,
    borderRadius: 16,
  },
  noChartContainer: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 15,
    padding: 40,
    borderRadius: 12,
    alignItems: "center",
  },
  noChartText: {
    fontSize: 14,
    color: "#999",
  },
  summaryContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 15,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  summaryLabel: {
    fontSize: 11,
    color: "#666",
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2b78c5",
    marginTop: 4,
  },
  recentList: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 8,
    borderRadius: 12,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  recentItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  recentLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  recentIcon: {
    marginRight: 10,
  },
  recentInfo: {
    flex: 1,
  },
  recentPatientName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  recentComplaint: {
    fontSize: 11,
    color: "#666",
    marginTop: 2,
  },
  recentDate: {
    fontSize: 10,
    color: "#999",
    marginTop: 2,
  },
  recentIdsRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: 12,
    marginTop: 4,
  },
  recentIdText: {
    fontSize: 9,
    color: "#888",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  recentStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  recentStatusText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "500",
  },
  emptyContainer: {
    padding: 30,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: "#999",
  },
  loader: {
    padding: 30,
  },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  navItem: {
    alignItems: "center",
  },
  navText: {
    fontSize: 11,
    marginTop: 3,
  },
  // ✅ Bottom Sheet Styles
  bottomSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  bottomSheetContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  bottomSheetTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  bottomSheetBody: {
    padding: 16,
  },
  sheetItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sheetItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  sheetItemNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2b78c5',
    width: 30,
  },
  sheetItemInfo: {
    flex: 1,
  },
  sheetItemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  sheetItemComplaint: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  sheetItemDate: {
    fontSize: 10,
    color: '#999',
    marginTop: 2,
  },
  sheetItemId: {
    fontSize: 9,
    color: '#888',
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    marginTop: 2,
  },
  sheetStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sheetStatusText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '500',
  },
  sheetLoader: {
    padding: 30,
  },
  emptySheetContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptySheetText: {
    fontSize: 14,
    color: '#999',
  },
});