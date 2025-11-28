// src/pages/ReportsPage.js
import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Paper,
} from "@mui/material";
import axios from "axios";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  exportToCSV,
  exportToExcel,
  exportToPDF,
} from "../utils/exportUtils";
import "./Reports.css";
import { API_BASE } from "../config";

// ---------- Helpers ----------
function deriveCropType(f) {
  const p = (Number(f.paddySownExtentAcres) || 0) + (Number(f.paddySownExtentGuntas) || 0);
  const m = (Number(f.maizeSownExtentAcres) || 0) + (Number(f.maizeSownExtentGuntas) || 0);
  const o = (Number(f.othersAcres) || 0) + (Number(f.othersGuntas) || 0);

  const nonZero = [p > 0, m > 0, o > 0].filter(Boolean).length;
  if (nonZero === 0) return "None";
  if (nonZero > 1) return "Mixed";
  if (p > 0) return "Paddy";
  if (m > 0) return "Maize";
  if (o > 0) return "Others";
  return "None";
}

function formatDateISO(d) {
  if (!d) return "";
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toISOString().split("T")[0];
}

// ---------- Component ----------
export default function ReportsPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Filters
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedMandal, setSelectedMandal] = useState("");
  const [selectedDealer, setSelectedDealer] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [aadhaarSearch, setAadhaarSearch] = useState("");

  // Pagination (client-side)
  const [page, setPage] = useState(1);
  const [perPage] = useState(50);

  // Role from localStorage ('admin' or other)
  const role = localStorage.getItem("role") || "user";
  const isAdmin = role === "admin";

  useEffect(() => {
    fetchRecords();
  }, []);

  // async function fetchRecords() {
  //   try {
  //     setLoading(true);
  //     setError("");
  //     const resp = await axios.get("http://localhost:5000/api/farmers");
  //     setRecords(Array.isArray(resp.data) ? resp.data : []);
  //   } catch (err) {
  //     console.error(err);
  //     setError("Unable to fetch records from server.");
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  const fetchRecords = async () => {
  try {
    setLoading(true);
    setError("");

    const response = await fetch(API_BASE + "farmers");
    const data = await response.json();

    if (!response.ok) {
      setError("Unable to fetch farmer reports.");
      return;
    }

    const role = localStorage.getItem("role");
    const dealer = JSON.parse(localStorage.getItem("dealer")); // stored earlier after login

    // ------------------------------
    // ⭐ CASE 1: ADMIN → return ALL
    // ------------------------------
    if (role === "admin") {
      setRecords(data);
      return;
    }

    // ------------------------------
    // ⭐ CASE 2: DEALER → FILTER
    // ------------------------------
    if (role === "dealer" && dealer?.iFMSId) {
      const dealerIFMS = Number(dealer.iFMSId);

      const filtered = data.filter((farmer) =>
        farmer.consumptionHistory?.some(
          (h) => Number(h.iFMSId) === dealerIFMS
        )
      );

      setRecords(filtered);
      return;
    }

    // ------------------------------
    // DEFAULT → no results
    // ------------------------------
    setRecords([]);

  } catch (err) {
    setError("Server error fetching reports.");
  } finally {
    setLoading(false);
  }
};

  

  // Derive crop field and flatten required values for each farmer
  const enriched = useMemo(() => {
    return records.map((r) => {
      const cropType = deriveCropType(r);
      const totalSownAcres = Number(r.totalSownExtentAcres ?? (
        (Number(r.paddySownExtentAcres)||0) + (Number(r.maizeSownExtentAcres)||0) + (Number(r.othersAcres)||0)
      ));
      const totalSownGuntas = Number(r.totalSownExtentGuntas ?? (
        (Number(r.paddySownExtentGuntas)||0) + (Number(r.maizeSownExtentGuntas)||0) + (Number(r.othersGuntas)||0)
      ));
      // latest consumption entry
      const lastConsumption = r.consumptionHistory && r.consumptionHistory.length
        ? r.consumptionHistory[r.consumptionHistory.length - 1]
        : null;

      return {
        ...r,
        cropType,
        totalSownAcres,
        totalSownGuntas,
        latestBagsConsumed: lastConsumption ? Number(lastConsumption.bagsConsumed || 0) : Number(r.bagsConsumed || 0),
        latestBagsLeft: lastConsumption ? Number(lastConsumption.bagsLeft || r.bagsLeft || 0) : Number(r.bagsLeft || 0),
        latestDealerName: lastConsumption ? lastConsumption.dealerName || "" : (lastConsumption?.dealerName || ""),
        latestIFMS: lastConsumption ? lastConsumption.iFMSId || "" : "",
        latestConsumptionDate: lastConsumption ? lastConsumption.date : null,
      };
    });
  }, [records]);

  // Filters: date range applies to consumptionHistory entries for some admin reports & aadhaar report.
  // For summary tables, we filter farmers when totalSown / mandal / district matches and date range not applied.

  // Build filtered list for tables based on mandal/district (admin) & search
  const filteredForSummary = enriched.filter((f) => {
    if (selectedMandal && f.mandal !== selectedMandal) return false;
    if (selectedDistrict && f.district !== selectedDistrict) return false;
    return true;
  });

  // Paging for summary
  const totalPages = Math.max(1, Math.ceil(filteredForSummary.length / perPage));
  const pagedSummary = filteredForSummary.slice((page - 1) * perPage, page * perPage);

  // Aggregations
  const totalBagsConsumed = filteredForSummary.reduce((s, r) => s + Number(r.bagsConsumed || 0), 0);
  const totalBagsLeft = filteredForSummary.reduce((s, r) => s + Number(r.bagsLeft || 0), 0);

  // Mandal and Dealer lists
  const mandalList = Array.from(new Set(records.map((r) => r.mandal).filter(Boolean))).sort();
  const districtList = Array.from(new Set(records.map((r) => r.district).filter(Boolean))).sort();

  // Dealer list derived from consumptionHistory entries
  const dealersSet = new Map(); // key -> {name, iFMSId}
  records.forEach((r) => {
    (r.consumptionHistory || []).forEach((c) => {
      if (c && c.dealerName) {
        dealersSet.set(`${c.dealerName}___${c.iFMSId}`, { name: c.dealerName, iFMSId: c.iFMSId });
      }
    });
  });
  const dealerList = Array.from(dealersSet.values());

  // Helper to filter consumption entries by date range & dealer & mandal
  function getFilteredConsumptionEntries() {
    const entries = [];
    enriched.forEach((farmer) => {
      (farmer.consumptionHistory || []).forEach((entry) => {
        const date = entry.date ? new Date(entry.date) : null;
        if (fromDate && date && new Date(fromDate) > date) return;
        if (toDate && date && new Date(toDate) < date) return;
        if (selectedMandal && farmer.mandal !== selectedMandal) return;
        if (selectedDistrict && farmer.district !== selectedDistrict) return;
        if (selectedDealer && String(entry.iFMSId) !== String(selectedDealer)) return;
        entries.push({
          date: date ? date.toISOString().split("T")[0] : "",
          dealerName: entry.dealerName || "",
          iFMSId: entry.iFMSId || "",
          village: farmer.village || "",
          ppbNumber: farmer.ppbNumber,
          name: farmer.name,
          cropExtent: `${farmer.totalSownAcres} ac / ${farmer.totalSownGuntas} gts`,
          cropType: farmer.cropType,
          consumedBags: Number(entry.bagsConsumed || 0),
          leftBags: Number(entry.bagsLeft || 0),
        });
      });
    });

    // Also include latest snapshot if no history present
    if (entries.length === 0) {
      enriched.forEach((farmer) => {
        // if farmer has latestBagsConsumed or latestBagsLeft and within filters, add a row as snapshot
        const date = farmer.latestConsumptionDate ? new Date(farmer.latestConsumptionDate) : null;
        if (fromDate && date && new Date(fromDate) > date) return;
        if (toDate && date && new Date(toDate) < date) return;
        if (selectedMandal && farmer.mandal !== selectedMandal) return;
        if (selectedDistrict && farmer.district !== selectedDistrict) return;
        // skip if no consumption at all
        if (!farmer.latestBagsConsumed && !farmer.latestBagsLeft) return;
        entries.push({
          date: date ? date.toISOString().split("T")[0] : "",
          dealerName: farmer.latestDealerName || "",
          iFMSId: farmer.latestIFMS || "",
          village: farmer.village || "",
          ppbNumber: farmer.ppbNumber,
          name: farmer.name,
          cropExtent: `${farmer.totalSownAcres} ac / ${farmer.totalSownGuntas} gts`,
          cropType: farmer.cropType,
          consumedBags: farmer.latestBagsConsumed,
          leftBags: farmer.latestBagsLeft,
        });
      });
    }

    // sort by date desc
    entries.sort((a, b) => (a.date < b.date ? 1 : -1));
    return entries;
  }

  const consumptionEntries = useMemo(getFilteredConsumptionEntries, [
    enriched,
    fromDate,
    toDate,
    selectedMandal,
    selectedDealer,
    selectedDistrict,
  ]);

  // Aadhaar lookup: if user enters aadhaar and hits search, build lines for that aadhaar's consumptionHistory
  const [aadhaarLines, setAadhaarLines] = useState([]);
  async function handleAadhaarSearch() {
    setError("");
    setAadhaarLines([]);
    if (!aadhaarSearch) {
      setError("Enter Aadhaar to search.");
      return;
    }
    // find farmer(s) with that aadhaar
    const match = enriched.filter((f) => String(f.aadharNumber || f.aadharNumber || "") === String(aadhaarSearch));
    if (!match.length) {
      setError("No farmer with that Aadhaar found.");
      return;
    }
    // build lines from consumptionHistory
    const lines = [];
    match.forEach((farmer) => {
      (farmer.consumptionHistory || []).forEach((entry) => {
        lines.push({
          date: entry.date ? formatDateISO(entry.date) : "",
          iFMSId: entry.iFMSId || "",
          dealerName: entry.dealerName || "",
          purchasedBags: entry.bagsConsumed || 0,
        });
      });
    });
    if (!lines.length) {
      setError("No purchase records found for this Aadhaar.");
    }
    setAadhaarLines(lines.sort((a, b) => (a.date < b.date ? 1 : -1)));
  }

  // ---------------- Export helpers - prepare flattened table objects
  const userSummaryRows = filteredForSummary.map((r) => ({
    "PPB Number": r.ppbNumber,
    "Farmer Name": r.name,
    "Crop Extent": `${r.totalSownAcres} ac / ${r.totalSownGuntas} gts`,
    "Crop Type": r.cropType,
    "Total Bags Consumed": r.bagsConsumed || 0,
    "Total Bags Left": r.bagsLeft || 0,
  }));

  const adminEntriesForExport = consumptionEntries.map((e) => ({
    Date: e.date,
    Dealer: e.dealerName,
    IFMS: e.iFMSId,
    Village: e.village,
    "PPB Number": e.ppbNumber,
    "Farmer Name": e.name,
    "Crop Extent": e.cropExtent,
    "Crop Type": e.cropType,
    "Consumed Bags": e.consumedBags,
  }));

  // color row helper
  function rowStyleFor(f) {
    const consumed = Number(f.bagsConsumed || 0);
    const eligibility = Number(f.eligibility || 0);
    if (consumed > eligibility && eligibility > 0) return { background: "#fdecea" };
    if (consumed === eligibility && eligibility > 0) return { background: "#fffbe6" };
    return {};
  }

  // ---------- UI ----------
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 2, color: "#0A2E57" }}>
        Fertilizer Reports
      </Typography>

      {loading && <CircularProgress />}

      {error && (
        <Box sx={{ mb: 2 }}>
          <Typography color="error">{error}</Typography>
        </Box>
      )}

      {/* Top Controls */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              label="From Date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              label="To Date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Grid>

          <Grid item xs={12} md={2}>
            <TextField
              select
              label="Mandal"
              value={selectedMandal}
              onChange={(e) => setSelectedMandal(e.target.value)}
              fullWidth
            >
              <MenuItem value="">All</MenuItem>
              {mandalList.map((m) => (
                <MenuItem key={m} value={m}>
                  {m}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} md={2}>
            <TextField
              select
              label="District"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              fullWidth
            >
              <MenuItem value="">All</MenuItem>
              {districtList.map((d) => (
                <MenuItem key={d} value={d}>
                  {d}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} md={2} sx={{ display: "flex", gap: 1 }}>
            <Button
              variant="contained"
              onClick={() => {
                // reset filters quickly
                setFromDate("");
                setToDate("");
                setSelectedMandal("");
                setSelectedDistrict("");
                setSelectedDealer("");
                setPage(1);
              }}
            >
              Reset
            </Button>
            <Button
              variant="outlined"
              onClick={() => {
                // quick re-fetch
                fetchRecords();
              }}
            >
              Refresh
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* User vs Admin controls */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center" className="filters-row">
          {/* Left: summary for user */}
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Total Bags Consumed: <span style={{ color: "#2e7d32" }}>{totalBagsConsumed}</span>
              &nbsp; | &nbsp;
              Total Bags Left: <span style={{ color: "#2e7d32" }}>{totalBagsLeft}</span>
            </Typography>
          </Grid>

          {/* Right: dealer filter (admin only) and exports */}
          <Grid item xs={12} md={6} sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }} className="export-buttons">
            {isAdmin && (
              <TextField
                select
                value={selectedDealer}
                onChange={(e) => setSelectedDealer(e.target.value)}
                label="Dealer (IFMSId)"
                size="small"
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">All Dealers</MenuItem>
                {dealerList.map((d) => (
                  <MenuItem key={d.iFMSId} value={d.iFMSId}>
                    {d.name} — {d.iFMSId}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <Button
              variant="contained"
              onClick={() => exportToExcel(isAdmin ? adminEntriesForExport : userSummaryRows, "reports.xlsx")}
            >
              Excel
            </Button>
            <Button
              variant="contained"
              onClick={() => exportToCSV(isAdmin ? adminEntriesForExport : userSummaryRows, "reports.csv")}
            >
              CSV
            </Button>
            <Button
              variant="contained"
              onClick={() =>
                exportToPDF(isAdmin ? adminEntriesForExport : userSummaryRows, isAdmin ? Object.keys(adminEntriesForExport[0] || {}) : Object.keys(userSummaryRows[0] || {}), "Fertilizer Report")
              }
            >
              PDF
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* MAIN: Tables & Charts */}
      <Grid container spacing={2}>
        {/* Left column: Charts */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Bags: Consumed vs Left</Typography>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={[
                    { name: "Consumed", value: totalBagsConsumed },
                    { name: "Left", value: totalBagsLeft },
                  ]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  <Cell fill="#4caf50" />
                  <Cell fill="#ff9800" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Eligibility vs Consumed (sample)</Typography>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={filteredForSummary.slice(0, 20).map((r) => ({ name: r.name, eligibility: Number(r.eligibility || 0), consumed: Number(r.bagsConsumed || 0) }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="eligibility" fill="#4caf50" />
                <Bar dataKey="consumed" fill="#ff9800" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Right column: Table */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6">Farmer Summary</Typography>
            <div className="report-table-wrapper" style={{ marginTop: 12 }}>
              <table className="report-table">
                <thead>
                  <tr>
                    <th>PPB</th>
                    <th>Name</th>
                    <th>Crop Extent</th>
                    <th>Crop Type</th>
                    <th>Consumed</th>
                    <th>Left</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedSummary.map((r) => (
                    <tr key={r.ppbNumber} style={rowStyleFor(r)}>
                      <td>{r.ppbNumber}</td>
                      <td>{r.name}</td>
                      <td>{`${r.totalSownAcres} ac / ${r.totalSownGuntas} gts`}</td>
                      <td>{r.cropType}</td>
                      <td>{r.bagsConsumed || 0}</td>
                      <td>{r.bagsLeft || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <Box className="page-controls" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
              <Typography variant="body2">
                Page {page} / {totalPages}
              </Typography>
              <Box>
                <Button size="small" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
                <Button size="small" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Button>
              </Box>
            </Box>
          </Paper>

          {/* Admin Detailed Entries */}
          {isAdmin && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6">Admin — Detailed Consumption Entries</Typography>
              <div className="report-table-wrapper" style={{ marginTop: 12 }}>
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Dealer</th>
                      <th>IFMS</th>
                      <th>Village</th>
                      <th>PPB</th>
                      <th>Farmer</th>
                      <th>Crop Extent</th>
                      <th>Crop Type</th>
                      <th>Consumed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {consumptionEntries.map((e, i) => (
                      <tr key={`${e.ppbNumber}-${i}`} style={{ background: e.consumedBags > (Number(e.eligibility) || 0) ? "#fdecea" : undefined }}>
                        <td>{e.date}</td>
                        <td>{e.dealerName}</td>
                        <td>{e.iFMSId}</td>
                        <td>{e.village}</td>
                        <td>{e.ppbNumber}</td>
                        <td>{e.name}</td>
                        <td>{e.cropExtent}</td>
                        <td>{e.cropType}</td>
                        <td>{e.consumedBags}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Aadhaar search block */}
      <Paper sx={{ p: 2, mt: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField label="Search by Aadhaar" value={aadhaarSearch} onChange={(e) => setAadhaarSearch(e.target.value)} fullWidth />
          </Grid>
          <Grid item>
            <Button variant="contained" onClick={handleAadhaarSearch}>Search</Button>
          </Grid>
        </Grid>

        {/* Aadhaar lines */}
        <Box sx={{ mt: 2 }}>
          {aadhaarLines.length > 0 ? (
            <div className="report-table-wrapper">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>IFMS</th>
                    <th>Dealer</th>
                    <th>Purchased Bags</th>
                  </tr>
                </thead>
                <tbody>
                  {aadhaarLines.map((l, idx) => (
                    <tr key={idx}>
                      <td>{l.date}</td>
                      <td>{l.iFMSId}</td>
                      <td>{l.dealerName}</td>
                      <td>{l.purchasedBags}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Typography variant="body2" sx={{ mt: 1, color: "#666" }}>
              Enter Aadhaar and click Search to view purchase history (if available).
            </Typography>
          )}
        </Box>
      </Paper>
    </Box>
  );
}
