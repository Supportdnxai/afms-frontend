// ApplicationForm.js
import React, { useState } from "react";
import {
  TextField,
  Button,
  Grid,
  Paper,
  Typography,
  Alert,
  Stack,
} from "@mui/material";
import axios from "axios";
import "./ApplicationForm.css";
import { API_BASE } from "../config";

export default function ApplicationForm() {
  const [ppbNumber, setPpbNumber] = useState("");
  const [farmer, setFarmer] = useState(null);

  // form fields (we interpret consumed as "bags to consume now")
  const [formData, setFormData] = useState({
    paddyAcres: 0,
    paddyGuntas: 0,
    maizeAcres: 0,
    maizeGuntas: 0,
    othersAcres: 0,
    othersGuntas: 0,
    eligibility: 0, // integer bags
    consumedNow: 0, // number of bags to consume now (subject to cycle limit)
    leftOver: 0,
  });

  const [otpStage, setOtpStage] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // helper: dealer from localStorage (must be present for updates)
  const dealer = JSON.parse(localStorage.getItem("dealer") || "null");

  // ---------- helpers ----------
  const toAcres = (acres = 0, guntas = 0) => {
    const a = Number(acres) || 0;
    const g = Number(guntas) || 0;
    return a + g / 40; // 40 guntas = 1 acre
  };

  const roundInt = (num) => Math.max(0, Math.round(Number(num) || 0));

  // calculate total sown from form (Paddy+Maize+Others)
  const calcTotalSownFromForm = (fd) => {
    return (
      toAcres(fd.paddyAcres, fd.paddyGuntas) +
      toAcres(fd.maizeAcres, fd.maizeGuntas) +
      toAcres(fd.othersAcres, fd.othersGuntas)
    );
  };

  const calcEligibilityFromForm = (fd) => {
    const paddy = toAcres(fd.paddyAcres, fd.paddyGuntas);
    const maize = toAcres(fd.maizeAcres, fd.maizeGuntas);
    const others = toAcres(fd.othersAcres, fd.othersGuntas);

    const raw = paddy * 3 + maize * 4 + others * 3;
    return roundInt(Math.ceil(raw)); // round up to integer
  };

  const getTotalArableFromFarmer = (f) => {
    if (!f) return 0;
    return toAcres(f.finalArableAreaAcres, f.finalArableAreaGuntas);
  };

  // sum bagsConsumed entries within last N days (20)
  const sumConsumedInWindow = (consumptionHistory = [], days = 20) => {
    if (!Array.isArray(consumptionHistory)) return 0;
    const now = new Date();
    const lower = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return consumptionHistory.reduce((sum, entry) => {
      try {
        const d = new Date(entry.date);
        if (d >= lower && !isNaN(d)) {
          return sum + Number(entry.bagsConsumed || 0);
        }
      } catch (e) {
        // ignore malformed date
      }
      return sum;
    }, 0);
  };

  // ---------- SEARCH FARMER ----------
  const searchPPB = async () => {
    setSuccessMsg("");
    setErrorMsg("");
    setFarmer(null);
    setOtpStage(false);
    setEnteredOtp("");
    setFormData({
      paddyAcres: 0,
      paddyGuntas: 0,
      maizeAcres: 0,
      maizeGuntas: 0,
      othersAcres: 0,
      othersGuntas: 0,
      eligibility: 0,
      consumedNow: 0,
      leftOver: 0,
    });

    if (!ppbNumber.trim()) {
      setErrorMsg("Please enter a valid PPB Number.");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.get(API_BASE + `farmers/${ppbNumber}`);
      const f = res.data;

      if (!f) {
        setErrorMsg("Farmer not found.");
        return;
      }

      // prepare initial form values from backend fields
      const init = {
        paddyAcres: Number(f.paddySownExtentAcres) || 0,
        paddyGuntas: Number(f.paddySownExtentGuntas) || 0,
        maizeAcres: Number(f.maizeSownExtentAcres) || 0,
        maizeGuntas: Number(f.maizeSownExtentGuntas) || 0,
        othersAcres: Number(f.othersAcres) || 0,
        othersGuntas: Number(f.othersGuntas) || 0,
        eligibility: roundInt(Number(f.eligibility) || 0),
        consumedNow: 0,
        leftOver: roundInt(Number(f.bagsLeft) || 0),
      };

      // if eligibility is zero in backend, compute based on extents
      const totalSown = calcTotalSownFromForm(init);
      if (!init.eligibility || init.eligibility <= 0) {
        init.eligibility = calcEligibilityFromForm(init);
      } else {
        // ensure it's an int
        init.eligibility = roundInt(init.eligibility);
      }

      // compute left if backend didn't provide
      if (!init.leftOver && init.eligibility >= 0) {
        const consumedTotal = roundInt(Number(f.bagsConsumed) || 0);
        init.leftOver = Math.max(init.eligibility - consumedTotal, 0);
      }

      // commit
      setFarmer(f);
      setFormData(init);
      setSuccessMsg("Farmer details loaded successfully.");
    } catch (err) {
      console.error("searchPPB error:", err);
      setErrorMsg("Unable to fetch farmer details.");
    } finally {
      setLoading(false);
    }
  };

  // ---------- UPDATE FIELD ----------
  const updateField = (field, rawValue) => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!farmer) return;

    setFormData((prev) => {
      const updated = { ...prev };

      // numeric normalization for acres/guntas
      if (
        [
          "paddyAcres",
          "paddyGuntas",
          "maizeAcres",
          "maizeGuntas",
          "othersAcres",
          "othersGuntas",
        ].includes(field)
      ) {
        let num = Number(rawValue);
        if (isNaN(num) || num < 0) num = 0;
        updated[field] = num;

        // convert guntas >=40 into acres automatically
        const pairs = [
          ["paddyAcres", "paddyGuntas"],
          ["maizeAcres", "maizeGuntas"],
          ["othersAcres", "othersGuntas"],
        ];
        pairs.forEach(([aKey, gKey]) => {
          let a = Number(updated[aKey]) || 0;
          let g = Number(updated[gKey]) || 0;
          if (g >= 40) {
            const carry = Math.floor(g / 40);
            g = g % 40;
            a += carry;
          }
          updated[aKey] = a;
          updated[gKey] = g;
        });

        // ensure total sown does not exceed final arable
        const totalArable = getTotalArableFromFarmer(farmer);
        const totalSown = calcTotalSownFromForm(updated);
        if (totalSown - totalArable > 0.000001) {
          setErrorMsg(
            `Total sown area cannot exceed Final Arable Area (${totalArable.toFixed(
              2
            )} acres). Change ignored.`
          );
          return prev; // revert
        }

        // recalc eligibility & leftOver
        const newEligibility = calcEligibilityFromForm(updated);
        const existingTotalConsumed = roundInt(Number(farmer.bagsConsumed) || 0);
        // leftOver is eligibility - existingTotalConsumed (but not less than 0)
        let left = Math.max(newEligibility - existingTotalConsumed, 0);
        updated.eligibility = newEligibility;
        updated.leftOver = left;
        // if consumedNow > remainingInCycle, cap later when consumedNow changes
        return updated;
      }

      // consumedNow field (the number of bags the user wants now)
      if (field === "consumedNow") {
        let num = Number(rawValue);
        if (isNaN(num) || num < 0) num = 0;

        // compute cycle allowed & already consumed in window
        const totalSown = calcTotalSownFromForm(prev);
        const cycleAllowed = Math.ceil(totalSown); // Option A
        const alreadyInWindow = sumConsumedInWindow(
          farmer.consumptionHistory || [],
          20
        );

        const remainingInCycle = Math.max(cycleAllowed - alreadyInWindow, 0);

        // cap
        if (num > remainingInCycle) {
          num = remainingInCycle;
          setErrorMsg(
            `Cycle limit: ${cycleAllowed} bags. Already consumed in last 20 days: ${alreadyInWindow}. Remaining for this 20-day window: ${remainingInCycle}.`
          );
        }

        // Also cannot exceed eligibility - existingTotalConsumed
        const existingTotalConsumed = roundInt(Number(farmer.bagsConsumed) || 0);
        const maxAllowedByEligibility = Math.max(prev.eligibility - existingTotalConsumed, 0);
        if (num > maxAllowedByEligibility) {
          num = maxAllowedByEligibility;
          setErrorMsg(
            `Cannot consume more than remaining eligibility (${maxAllowedByEligibility} bags).`
          );
        }

        // update leftOver to reflect if this consumedNow were applied (not persisted yet)
        const hypotheticalTotalConsumed = existingTotalConsumed + num;
        const leftAfter = Math.max(prev.eligibility - hypotheticalTotalConsumed, 0);

        updated.consumedNow = num;
        updated.leftOver = leftAfter;
        return updated;
      }

      return prev;
    });
  };

  // ---------- SEND OTP ----------
  const sendOtp = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!farmer) {
      setErrorMsg("Please search and load a farmer record first.");
      return;
    }

    // don't allow updates if backend note exists
    if (remainingInCycle === 0) {
      setErrorMsg("Updates are blocked for this record: " + farmer.note);
      return;
    }

    // Aadhaar must be 12 digits before OTP allowed (per request)
    if (!farmer.aadharNumber || !/^\d{12}$/.test(String(farmer.aadharNumber))) {
      setErrorMsg("Aadhaar must be exactly 12 digits before sending OTP.");
      return;
    }

    // eligibility must be > 0
    if (!formData.eligibility || formData.eligibility <= 0) {
      setErrorMsg("Eligibility must be greater than 0 before submission.");
      return;
    }

    // consumedNow should be > 0 (or allow zero? we require at least 0)
    // Allow 0 if user only updating extents; still send OTP to confirm.
    try {
      setLoading(true);
      await axios.post(API_BASE + "auth/request-otp", {
        phone: farmer.phone,
      });

      setOtpStage(true);
      setSuccessMsg("OTP sent successfully. Please check your phone.");
    } catch (err) {
      console.error("sendOtp error:", err);
      setErrorMsg("Error sending OTP. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // ---------- VERIFY OTP and UPDATE ----------
  const verifyOtp = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!farmer) {
      setErrorMsg("Farmer details missing.");
      return;
    }

    try {
      setLoading(true);

      const verifyRes = await axios.post(API_BASE + "auth/verify-otp", {
        phone: farmer.phone,
        otp: enteredOtp,
      });

      if (!verifyRes.data || !verifyRes.data.success) {
        setErrorMsg(verifyRes.data?.message || "Invalid OTP.");
        return;
      }

      // compute updated totals
      const consumedNow = roundInt(Number(formData.consumedNow) || 0);
      const existingTotalConsumed = roundInt(Number(farmer.bagsConsumed) || 0);
      const newTotalConsumed = existingTotalConsumed + consumedNow;

      // eligibility: if backend provided positive eligibility, use it; else recalc from form data
      const backendEligibility = Number(farmer.eligibility) || 0;
      const computedEligibility = calcEligibilityFromForm({
        paddyAcres: formData.paddyAcres,
        paddyGuntas: formData.paddyGuntas,
        maizeAcres: formData.maizeAcres,
        maizeGuntas: formData.maizeGuntas,
        othersAcres: formData.othersAcres,
        othersGuntas: formData.othersGuntas,
      });
      const finalEligibility = backendEligibility > 0 ? roundInt(backendEligibility) : computedEligibility;

      // ensure newTotalConsumed doesn't exceed eligibility
      const boundedTotalConsumed = Math.min(newTotalConsumed, finalEligibility);
      const newBagsLeft = Math.max(finalEligibility - boundedTotalConsumed, 0);

      // Build update object (only needed fields)
      const updateObj = {
        othersAcres: Number(formData.othersAcres) || 0,
        othersGuntas: Number(formData.othersGuntas) || 0,
        eligibility: Number(finalEligibility),
        bagsConsumed: Number(boundedTotalConsumed),
        bagsLeft: Number(newBagsLeft),
        dealerName: dealer?.name || "",
        iFMSId: dealer?.iFMSId || null,
      };

      // include aadhaar only if valid 12 digits
      if (farmer?.aadharNumber && /^\d{12}$/.test(String(farmer.aadharNumber))) {
        // send as number or string — backend regex will accept both
        updateObj.aadharNumber = String(farmer.aadharNumber);
      }

      // send update request
      await axios.put(API_BASE + `farmers/${ppbNumber}`, updateObj);

      setSuccessMsg("Application updated successfully.");
      // reset UI
      setOtpStage(false);
      setFarmer(null);
      setPpbNumber("");
      setEnteredOtp("");
      setFormData({
        paddyAcres: 0,
        paddyGuntas: 0,
        maizeAcres: 0,
        maizeGuntas: 0,
        othersAcres: 0,
        othersGuntas: 0,
        eligibility: 0,
        consumedNow: 0,
        leftOver: 0,
      });
    } catch (err) {
      console.error("verifyOtp error:", err);
      setErrorMsg("Error verifying OTP or updating data.");
    } finally {
      setLoading(false);
    }
  };

  // helpers for cycle UI
  const totalSown = calcTotalSownFromForm(formData);
  const cycleAllowed = Math.ceil(totalSown);
  const alreadyInWindow = sumConsumedInWindow(farmer?.consumptionHistory || [], 20);
  const remainingInCycle = Math.max(cycleAllowed - alreadyInWindow, 0);

  // Aadhaar validation helper
  const isValidAadhaar = (val) => /^\d{12}$/.test(String(val || ""));

  // othersExceedsLimit helper
  const othersExceedsLimit = () => {
    if (!farmer) return false;
    const finalTotal = getTotalArableFromFarmer(farmer);
    const othersTotal = toAcres(formData.othersAcres, formData.othersGuntas);
    return othersTotal > finalTotal + 0.000001;
  };

  const totalArable = getTotalArableFromFarmer(farmer);
  const totalSownNow = calcTotalSownFromForm(formData);
  const allAreaUsed = totalArable > 0 && Math.abs(totalSownNow - totalArable) < 0.000001;

  return (
    <div className="application-page">
      <Paper elevation={4} className="application-card">
        <Typography variant="h5" className="form-title">
          Fertilizer Application Form
        </Typography>

        {successMsg && <Typography style={{ color: "green", marginBottom: 10 }}>{successMsg}</Typography>}
        {errorMsg && <Typography style={{ color: "red", marginBottom: 10 }}>{errorMsg}</Typography>}

        {!otpStage ? (
          <>
            <div className="ppb-search" style={{ marginBottom: 16 }}>
              <TextField
                label="Enter PPB Number"
                value={ppbNumber}
                onChange={(e) => setPpbNumber(e.target.value)}
                fullWidth
                variant="outlined"
              />
              <Button
                variant="contained"
                color="success"
                onClick={searchPPB}
                disabled={loading}
                sx={{ ml: 2 }}
              >
                {loading ? "Searching..." : "Search"}
              </Button>
            </div>

            {farmer && (
              <Grid container spacing={2} className="form-grid">
                {/* Basic info */}
                <Grid item xs={12} sm={6}>
                  <TextField label="PPB Number" value={farmer.ppbNumber || ""} fullWidth InputProps={{ readOnly: true }} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Name" value={farmer.name || ""} fullWidth InputProps={{ readOnly: true }} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Father Name" value={farmer.fatherName || ""} fullWidth InputProps={{ readOnly: true }} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Phone" value={farmer.phone || ""} fullWidth InputProps={{ readOnly: true }} />
                </Grid>

                {/* Aadhaar editable if missing or incorrect */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Aadhaar Number"
                    value={farmer?.aadharNumber || ""}
                    fullWidth
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^\d{0,12}$/.test(val)) {
                        setFarmer((prev) => ({ ...prev, aadharNumber: val }));
                      }
                    }}
                    error={farmer?.aadharNumber && !isValidAadhaar(farmer?.aadharNumber)}
                    helperText={
                      farmer?.aadharNumber && !isValidAadhaar(farmer?.aadharNumber)
                        ? "Aadhaar must be exactly 12 digits"
                        : ""
                    }
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField label="Mandal" value={farmer.mandal || ""} fullWidth InputProps={{ readOnly: true }} />
                </Grid>
                <Grid item xs={12}>
                  <TextField label="Village" value={farmer.village || ""} fullWidth InputProps={{ readOnly: true }} />
                </Grid>

                {/* Final arable */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Final Arable Area (Acres)"
                    value={farmer.finalArableAreaAcres ?? 0}
                    fullWidth
                    InputProps={{ readOnly: true }}
                    helperText={`Total scalable area (acres)`}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Final Arable Area (Guntas)" value={farmer.finalArableAreaGuntas ?? 0} fullWidth InputProps={{ readOnly: true }} />
                </Grid>

                {/* Paddy (read-only) */}
                <Grid item xs={12} sm={6}>
                  <TextField label="Paddy Sown Acres" value={formData.paddyAcres} fullWidth InputProps={{ readOnly: true }} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Paddy Sown Guntas" value={formData.paddyGuntas} fullWidth InputProps={{ readOnly: true }} helperText="40 guntas = 1 acre" />
                </Grid>

                {/* Maize (read-only) */}
                <Grid item xs={12} sm={6}>
                  <TextField label="Maize Sown Acres" value={formData.maizeAcres} fullWidth InputProps={{ readOnly: true }} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Maize Sown Guntas" value={formData.maizeGuntas} fullWidth InputProps={{ readOnly: true }} helperText="40 guntas = 1 acre" />
                </Grid>

                {/* Others (editable, but constrained) */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Others Acres"
                    type="number"
                    value={formData.othersAcres}
                    onChange={(e) => updateField("othersAcres", e.target.value)}
                    fullWidth
                    error={othersExceedsLimit()}
                    helperText={othersExceedsLimit() ? "Others extent cannot exceed Final Arable Area" : ""}
                    inputProps={{ min: 0 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Others Guntas"
                    type="number"
                    value={formData.othersGuntas}
                    onChange={(e) => updateField("othersGuntas", e.target.value)}
                    fullWidth
                    error={othersExceedsLimit()}
                    helperText={othersExceedsLimit() ? "Others extent cannot exceed Final Arable Area" : "40 guntas = 1 acre"}
                    inputProps={{ min: 0 }}
                  />
                </Grid>

                {/* Summary */}
                <Grid item xs={12} sm={6}>
                  <TextField label="Total Sown Area (Acres)" value={totalSownNow.toFixed(2)} fullWidth InputProps={{ readOnly: true }} helperText={`Cannot exceed Final Arable Area (${totalArable.toFixed(2)} acres)`} />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField label="Eligibility (Bags)" value={formData.eligibility} fullWidth InputProps={{ readOnly: true }} helperText="Auto-calculated based on crop extents" />
                </Grid>

                {/* Bags Consumed now (subject to cycle/eligibility) */}
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="Bags to Consume Now"
                    type="number"
                    value={formData.consumedNow}
                    onChange={(e) => updateField("consumedNow", e.target.value)}
                    fullWidth
                    inputProps={{ min: 0 }}
                    disabled={remainingInCycle === 0}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField label="Bags Left (if this consumption applied)" value={formData.leftOver} fullWidth InputProps={{ readOnly: true }} />
                </Grid>

                {/* Cycle info */}
                <Grid item xs={12}>
                  <Typography variant="body2" color="textSecondary">
                    Cycle rules: Cycle limit = ceil(total sown acres) bags per 20-day window.
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Cycle Allowed: <strong>{cycleAllowed}</strong> &nbsp;|&nbsp; Consumed in last 20 days: <strong>{alreadyInWindow}</strong> &nbsp;|&nbsp; Remaining this window: <strong>{remainingInCycle}</strong>
                  </Typography>
                </Grid>

                {allAreaUsed && (
                  <Grid item xs={12}>
                    <Alert severity="info">All arable area has been fully allocated across crops.</Alert>
                  </Grid>
                )}

                {/* Note from backend disables submit */}
                {farmer?.note && (
                  <Grid item xs={12}>
                    <Alert severity="error">{farmer.note}</Alert>
                  </Grid>
                )}

                <Grid item xs={12}>
                  <Button
                    variant="contained"
                    color="success"
                    fullWidth
                    onClick={sendOtp}
                    disabled={
                      loading ||
                      !farmer ||
                      remainingInCycle === 0 ||
                      formData.eligibility <= 0 ||
                      !isValidAadhaar(farmer?.aadharNumber)
                    }
                  >
                    {loading ? "Sending OTP..." : "Submit & Send OTP"}
                  </Button>
                </Grid>
              </Grid>
            )}
          </>
        ) : (
          // OTP Stage
          <div className="otp-section">
            <Typography variant="h6">Verify OTP</Typography>
            <Typography variant="body2">OTP sent to {farmer?.phone}</Typography>

            <TextField label="Enter OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} fullWidth sx={{ mt: 2 }} />

            <Button variant="contained" color="success" fullWidth onClick={verifyOtp} disabled={loading} sx={{ mt: 2 }}>
              {loading ? "Verifying..." : "Verify & Submit"}
            </Button>
          </div>
        )}

      </Paper>
    </div>
  );
}
