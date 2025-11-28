import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../index";
import logo1 from "../assets/logo1.jpg";
import "./LoginPage.css";
import { API_BASE } from "../config";


export default function LoginPage() {
  console.log("🚀 FINAL API URL FROM APP:", API_BASE);
  const { setUserMobile } = useContext(UserContext);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const admins = ["9642430534", "89851169441", "9908678735", "9494180169", "8977752780"]
  // const ADMIN_MOBILE = "9642430534" || "89851169441" || "9908678735" || "9494180169" || "8977752780";
  const ADMIN_MOBILE = "9494180169"
  // 🔍 Validate Dealer Before Sending OTP
  const validateDealer = async () => {
    try {
      const res = await fetch(API_BASE + `dealers?phone=${mobile}`);
      const dealers = await res.json();
      return dealers.length > 0 ? dealers[0] : null;
    } catch {
      return null;
    }
  };

  // ------------------ SEND OTP ------------------ //
  const sendOTP = async () => {
    setMessage("");

    if (!mobile || mobile.length !== 10) {
      setMessage("Enter valid 10-digit mobile number");
      return;
    }

    let dealer = null;

    // Skip dealer check for Admin
    // if (mobile !== ADMIN_MOBILE) {
    if(!admins.includes(mobile)){ 
      dealer = await validateDealer();
      if (!dealer) {
        setMessage("Dealer not found. Contact administrator.");
        return;
      }
    }

    try {
      console.log("FINAL API URL = ", API_BASE + "auth/request-otp");
      const response = await fetch(API_BASE + "auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: mobile }),
      });

      const data = await response.json();

      if (data.success) {
        setOtpSent(true);
        setMessage(`OTP sent successfully to ${mobile}`);

        if (dealer) {
          localStorage.setItem("dealerName", dealer.name);
          localStorage.setItem("dealerPhone", dealer.phone);
          localStorage.setItem("dealerId", dealer._id);
        }
      } else {
        setMessage(data.message || "Failed to send OTP.");
      }
    } catch (error) {
      setMessage("Unable to reach server. Try again.");
    }
  };

  // ------------------ VERIFY OTP ------------------ //
  const verifyOTP = async () => {
    if (!otp) {
      setMessage("Enter OTP");
      return;
    }

    try {
      const response = await fetch(API_BASE + "auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: mobile, otp }),
      });

      const data = await response.json();

      if (data.success) {
        setUserMobile(mobile);
        localStorage.setItem("userMobile", mobile);

        if (admins.includes(mobile)) {
          localStorage.setItem("role", "admin");
        } else {
          localStorage.setItem("role", "dealer");
        }
  // Fetch dealer details after OTP verification
  const dealerRes = await fetch(API_BASE + `dealers?phone=${mobile}`
  );
  const dealerData = await dealerRes.json();

  if (!dealerData || dealerData.length === 0) {
    setMessage("Dealer not found. Contact Admin.");
    return;
  }

  const dealer = dealerData[0];

  // Store dealer details
  localStorage.setItem("dealer", JSON.stringify(dealer));
  // localStorage.setItem("userMobile", mobile);

  navigate("/home");
}

         else {
        setMessage(data.message || "Invalid OTP. Try again.");
      }
    } catch (error) {
      setMessage("Unable to reach server. Try again.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <img src={logo1} alt="Logo" className="login-logo" />
        <h2>Agriculture Fertilizer Monitoring System</h2>

        {!otpSent ? (
          <div className="input-group">
            <input
              type="tel"
              placeholder="Enter Mobile Number"
              maxLength="10"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
            <button onClick={sendOTP}>Send OTP</button>
          </div>
        ) : (
          <div className="input-group">
            <input
              type="text"
              placeholder="Enter OTP"
              maxLength="6"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
            <div className="otp-buttons">
              <button onClick={verifyOTP}>Verify OTP</button>
              <button onClick={sendOTP}>Resend OTP</button>
            </div>
          </div>
        )}

        <p className="message">{message}</p>
      </div>
    </div>
  );
}
