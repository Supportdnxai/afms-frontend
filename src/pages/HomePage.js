import React, { useState, useEffect } from "react";
import "./HomePage.css";
import logo1 from "../assets/logo1.jpg";
import img1 from "../assets/1.jpeg";
import img3 from "../assets/2.jpeg";
import slider1 from "../assets/4.jpg";
import slider2 from "../assets/5.jpg";
import slider3 from "../assets/6.jpg";

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = [slider1, slider2, slider3];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [slides.length]);

  return (
    <div className="homepage-container">
      {/* === Top 3 Small Images Row === */}
      <div className="image-row">
        <img src={img1} alt="Farm 1" />
        <img src={logo1} alt="AFMS Logo" className="center-logo" />
        <img src={img3} alt="Farm 3" />
      </div>

      {/* === Auto Slider Section === */}
      <div className="slider-section">
        <img
          src={slides[currentSlide]}
          alt="Slider"
          className="slider-image"
        />
        <div className="slider-overlay">
          <h2>Agriculture Fertilizer Monitoring System</h2>
        </div>
      </div>

      {/* === District Info Section === */}
      <section className="district-info">
        <h2>Welcome to Peddapalli District</h2>
        <p>
          Peddapalli district is located in the northern region of Telangana.
          Ramagundam city is an educational and industrial hub, known for its
          multi-cultural and linguistic diversity. Peddapalli Town is an
          educational hub and famous for agricultural activities.
        </p>
        <p>
          <strong>Geography:</strong> The district spreads over an area of{" "}
          4,614.74 square kilometres (1,781.76 sq mi).
        </p>
      </section>
    </div>
  );
}
