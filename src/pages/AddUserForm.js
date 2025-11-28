import React, { useState, useContext, useEffect } from "react";
import { UserContext } from "../index";
import { useNavigate } from "react-router-dom";
import "./AddUserForm.css";
import { API_BASE } from "../config";

export default function AddUserForm() {
  const { userMobile } = useContext(UserContext);
  const navigate = useNavigate();

  const [isAllowed, setIsAllowed] = useState(false);

  // ADMIN CHECK
  useEffect(() => {
    if (!userMobile) return;
    if (userMobile === "9642430534") {
      setIsAllowed(true);
    } else {
      navigate("/home");
    }
  }, [userMobile, navigate]);

  // STATES
  const [searchId, setSearchId] = useState("");
  const [dealer, setDealer] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    iFMSId: "",
    village: "",
    mandal: "",
    phone: "",
  });

  // ------------------------------
  // SEARCH DEALER
  // ------------------------------
  const searchDealer = async () => {
    if (!searchId.trim()) return;

    try {
      const res = await fetch(API_BASE +`dealers/${searchId}`);
      const data = await res.json();

      if (!res.ok) {
        setDealer(null);
        alert(data.message || "Dealer not found");
        return;
      }

      setDealer(data);
      setShowForm(false);
    } catch (err) {
      alert("Server error while searching dealer");
    }
  };

  // ------------------------------
  // SHOW ADD FORM
  // ------------------------------
  const openAddForm = () => {
    setDealer(null);
    setIsEditing(false);
    setFormData({
      name: "",
      iFMSId: "",
      village: "",
      mandal: "",
      phone: "",
    });
    setShowForm(true);
  };

  // ------------------------------
  // SHOW EDIT FORM
  // ------------------------------
  const openEditForm = () => {
    if (!dealer) return;

    setIsEditing(true);
    setFormData({
      name: dealer.name,
      iFMSId: dealer.iFMSId,
      village: dealer.village,
      mandal: dealer.mandal,
      phone: dealer.phone,
    });
    setShowForm(true);
  };

  // ------------------------------
  // DELETE DEALER
  // ------------------------------
  const deleteDealer = async () => {
    if (!dealer) return;

    if (!window.confirm("Are you sure you want to delete this dealer?")) return;

    try {
      const res = await fetch(API_BASE + `dealers/${dealer._id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Delete failed");
        return;
      }

      alert("Dealer deleted successfully");
      setDealer(null);
      setShowForm(false);
    } catch (err) {
      alert("Server error while deleting");
    }
  };

  // ------------------------------
  // SUBMIT ADD/EDIT DEALER
  // ------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    const url = isEditing
      ? API_BASE + `dealers/${dealer._id}`
      : API_BASE + "dealers";

    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Save failed");
        return;
      }

      alert(isEditing ? "Dealer updated!" : "Dealer added!");

      setDealer(data);
      setShowForm(false);
    } catch (err) {
      alert("Server error during save");
    }
  };

  const handleInput = (e) => {
    const { name, value } = e.target;
    setFormData((p) => ({ ...p, [name]: value }));
  };

  if (!isAllowed) return null;

  return (
    <div className="form-login-theme">
      <div className="form-card">
        <h2 className="form-title">Dealers Management</h2>

        {/* SEARCH BAR */}
        <div className="search-section">
          <input
            type="text"
            placeholder="Enter IFMS ID"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
          />
          <button onClick={searchDealer}>Search</button>
          <button className="add-btn" onClick={openAddForm}>
            Add New Dealer
          </button>
        </div>

        {/* DEALER DATA VIEW */}
        {dealer && (
          <div className="dealer-details">
            <h3>Dealer Details</h3>
            <p><b>Name:</b> {dealer.name}</p>
            <p><b>IFMS ID:</b> {dealer.iFMSId}</p>
            <p><b>Village:</b> {dealer.village}</p>
            <p><b>Mandal:</b> {dealer.mandal}</p>
            <p><b>Phone:</b> {dealer.phone}</p>

            <div className="action-buttons">
              <button onClick={openEditForm}>Edit</button>
              <button className="delete-btn" onClick={deleteDealer}>Delete</button>
            </div>
          </div>
        )}

        {/* ADD / EDIT FORM */}
        {showForm && (
          <form className="add-edit-form" onSubmit={handleSubmit}>
            <h3>{isEditing ? "Edit Dealer" : "Add Dealer"}</h3>

            <input
              type="text"
              name="name"
              placeholder="Name"
              value={formData.name}
              onChange={handleInput}
              required
            />
            <input
              type="text"
              name="iFMSId"
              placeholder="IFMS ID"
              value={formData.iFMSId}
              onChange={handleInput}
              required
            />
            <input
              type="text"
              name="village"
              placeholder="Village"
              value={formData.village}
              onChange={handleInput}
              required
            />
            <input
              type="text"
              name="mandal"
              placeholder="Mandal"
              value={formData.mandal}
              onChange={handleInput}
              required
            />
            <input
              type="text"
              name="phone"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={handleInput}
              required
            />

            <button type="submit">
              {isEditing ? "Update Dealer" : "Add Dealer"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
