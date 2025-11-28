import React, { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { UserContext } from "./index";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import ApplicationForm from "./pages/ApplicationForm";
import AddUserForm from "./pages/AddUserForm";
import ReportsPage from "./pages/ReportsPage";
import AppLayout from "./components/AppLayout";

// Private Route
const PrivateRoute = ({ children }) => {
  const { userMobile } = useContext(UserContext);
  return userMobile ? children : <Navigate to="/" />;
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      {/* Private routes wrapped with AppLayout */}
      <Route
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route path="/home" element={<HomePage />} />
        <Route path="/application" element={<ApplicationForm />} />
        <Route path="/adduser" element={<AddUserForm />} />
        <Route path="/reports" element={<ReportsPage />} />
      </Route>
    </Routes>
  );
}

export default App;
