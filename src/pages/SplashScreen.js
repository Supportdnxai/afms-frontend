import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function SplashScreen() {
  const navigate = useNavigate();
  useEffect(() => {
    const timer = setTimeout(() => navigate("/login"), 2500);
    return () => clearTimeout(timer);
  }, [navigate]);
  return (
    <div style={{display:"flex",justifyContent:"center",alignItems:"center",flexDirection:"column",height:"100vh",backgroundColor:"#fff"}}>
      <img src="/assets/logo1.jpg" alt="Logo 1" style={{ width:150, marginBottom:20 }} />
      <img src="/assets/logo2.png" alt="Logo 2" style={{ width:120 }} />
    </div>
  );
}
