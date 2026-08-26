import React, { useState } from "react";
import { View, StyleSheet } from "react-native";

import LoginScreen from "./screens/LoginScreen";
import DashboardScreen from "./screens/DashboardScreen";
import EmployeeDashboardScreen from "./screens/EmployeeDashboardScreen";
import PatientListScreen from "./screens/PatientListScreen";
import PatientDetailsScreen from "./screens/PatientDetailsScreen";
import AllPatientsScreen from "./screens/AllPatientsScreen";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState("");
  const [userName, setUserName] = useState("User");
  const [screen, setScreen] = useState("admissionlist");
  const [type, setType] = useState("all");
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [selectedAdmissionId, setSelectedAdmissionId] = useState(null);
  const [defaultTab, setDefaultTab] = useState("basic");

  const handleLogin = (employeeId) => {
    console.log("Login Success - Employee ID:", employeeId);
    setUser(employeeId);
    setIsLoggedIn(true);
    setScreen("admissionlist");
  };

  const handleLogout = () => {
    setUser("");
    setUserName("User");
    setIsLoggedIn(false);
    setScreen("admissionlist");
  };

  const handleDashboardNavigate = (navigationData) => {
    console.log("📱 Dashboard Navigation called with:", navigationData);
    
    if (navigationData && typeof navigationData === 'object' && navigationData.patientId && navigationData.admissionId) {
      console.log("✅ Opening patient with both IDs - Patient:", navigationData.patientId, "Admission:", navigationData.admissionId);
      setSelectedPatientId(navigationData.patientId);
      setSelectedAdmissionId(navigationData.admissionId);
      setDefaultTab(navigationData.openTab || "basic");
      setScreen("details");
      return true;
    }
    return false;
  };

  const handleNavigate = (value) => {
    console.log("Navigate called with:", value);
    
    if (handleDashboardNavigate(value)) {
      return;
    }
    
    if (value === "dashboard") {
      console.log("📋 Going to Dashboard Screen");
      setScreen("dashboard");
      return;
    }
    
    if (value === "allpatients") {
      console.log("📋 Going to All Patients Screen");
      setScreen("allpatients");
      return;
    }
    
    if (value === "admissionlist") {
      console.log("📋 Going to Admission List Screen");
      setScreen("admissionlist");
      return;
    }
    
    if (value === "today" || value === "open" || value === "inprogress" || value === "closed") {
      console.log("Going to Patient List with type:", value);
      setType(value);
      setScreen("list");
      return;
    }
    
    if (!isNaN(value) && value !== "") {
      console.log("Going to Patient Details with ID:", value);
      setSelectedPatientId(value);
      setSelectedAdmissionId(value);
      setScreen("details");
      return;
    }
    
    if (value === undefined || value === null) {
      console.log("🏠 Going back to Admission List");
      setScreen("admissionlist");
      setSelectedPatientId(null);
      setSelectedAdmissionId(null);
      setDefaultTab("basic");
      return;
    }
  };

  // ✅ NEW FUNCTION - For Patient Details back button
  const handleDetailsBackNavigation = () => {
    console.log("🏠 Going back to Dashboard from Patient Details");
    setScreen("dashboard");
    setSelectedPatientId(null);
    setSelectedAdmissionId(null);
    setDefaultTab("basic");
  };

  const handleDetailsNavigation = (params, openTab = "basic") => {
    console.log("🔄 Details Navigation called with:", params, "Tab:", openTab);
    
    if (params && typeof params === 'object') {
      console.log("📱 Opening previous visit:", params.admissionId);
      setSelectedPatientId(params.patientId || params.admissionId);
      setSelectedAdmissionId(params.admissionId);
      setDefaultTab(params.openTab || "services");
      setScreen("details");
    }
    else if (params) {
      console.log("📱 Opening patient details for ID:", params);
      setSelectedPatientId(params);
      setSelectedAdmissionId(params);
      setDefaultTab(openTab);
      setScreen("details");
    } else {
      // ✅ Call new function instead of direct setScreen
      handleDetailsBackNavigation();
    }
  };

  const handlePreviousVisitNav = (visitAdmissionId) => {
    console.log("🆕 Previous Visit Navigation - AdmissionId:", visitAdmissionId);
    if (visitAdmissionId) {
      setSelectedPatientId(visitAdmissionId);
      setSelectedAdmissionId(visitAdmissionId);
      setDefaultTab("services");
      setScreen("details");
    }
  };

  const handleUserNameChange = (name) => {
    console.log("Employee Name received:", name);
    setUserName(name);
  };

  console.log("App State - screen:", screen);

  return (
    <View style={styles.container}>
      {!isLoggedIn && <LoginScreen onLogin={handleLogin} />}

      {/* Dashboard Screen */}
      {isLoggedIn && screen === "dashboard" && (
        <DashboardScreen
          username={user}
          onLogout={handleLogout}
          onNavigate={handleNavigate}
          onUserNameChange={handleUserNameChange}
        />
      )}

      {/* Admission List Screen - DEFAULT SCREEN */}
      {isLoggedIn && screen === "admissionlist" && (
        <EmployeeDashboardScreen
          username={user}
          onLogout={handleLogout}
          onNavigate={handleNavigate}
          onUserNameChange={handleUserNameChange}
        />
      )}

      {/* Patient List Screen (for Today, Open, InProgress, Closed) */}
      {isLoggedIn && screen === "list" && (
        <PatientListScreen
          userId={user}
          type={type}
          onPatientClick={(id) => {
            console.log("From List - Open Patient Details:", id);
            setSelectedPatientId(id);
            setSelectedAdmissionId(id);
            setScreen("details");
          }}
          onBack={() => {
            console.log("Back from List to Admission List");
            setScreen("admissionlist");
          }}
          username={userName}
        />
      )}

      {/* All Patients Screen */}
      {isLoggedIn && screen === "allpatients" && (
        <AllPatientsScreen
          onNavigate={(navigationData) => {
            console.log("From All Patients - Navigation Data:", navigationData);
            
            if (typeof navigationData === 'string') {
              if (navigationData === "dashboard") {
                setScreen("dashboard");
              } else if (navigationData === "admissionlist") {
                setScreen("admissionlist");
              } else {
                handleNavigate(navigationData);
              }
              return;
            }
            
            if (navigationData && navigationData.patientId) {
              setSelectedPatientId(navigationData.patientId);
              setSelectedAdmissionId(navigationData.admissionId || navigationData.patientId);
              setDefaultTab(navigationData.openTab || "basic");
              setScreen("details");
            }
          }}
          onBack={() => {
            console.log("Back from All Patients to Admission List");
            setScreen("admissionlist");
          }}
          username={userName}
          employeeId={user}
        />
      )}

      {/* Patient Details Screen */}
      {isLoggedIn && screen === "details" && selectedPatientId && (
        <PatientDetailsScreen
          route={{ params: { 
            patientId: selectedPatientId, 
            admissionId: selectedAdmissionId || selectedPatientId,
            previousVisitId: defaultTab === "services" ? (selectedAdmissionId || selectedPatientId) : null,
            isPreviousVisit: defaultTab === "services",
            openTab: defaultTab 
          }}}
          onNavigate={handleDetailsNavigation}
          onPreviousVisitNav={handlePreviousVisitNav}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});