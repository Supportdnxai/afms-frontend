import React, { useState, useEffect } from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  IconButton,
  AppBar,
  Toolbar,
  Typography,
  useMediaQuery,
} from "@mui/material";
import {
  Home,
  Assignment,
  People,
  BarChart,
  Menu,
  Logout,
} from "@mui/icons-material";
import { useNavigate, Outlet } from "react-router-dom";
import logo1 from "../assets/logo1.jpg";
import "./AppLayout.css";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMobile, setUserMobile] = useState(null);
  const [dealer, setDealer] = useState(null);
  
  const isMobile = useMediaQuery("(max-width: 768px)");
  const navigate = useNavigate();
  
  // Load user + dealer info from storage
  useEffect(() => {
    const storedMobile = localStorage.getItem("userMobile");
    const dealerName = localStorage.getItem("dealerName");
    const dealerPhone = localStorage.getItem("dealerPhone");

    if (storedMobile) setUserMobile(storedMobile);
    if (dealerName && dealerPhone) {
      setDealer({
        shortName: dealerName,
        phone: dealerPhone,
      });
    }
  }, []);

  const isAdmin = ["9642430534", "89851169441", "9908678735", "9494180169", "8977752780"].includes(userMobile) ; // static admin

  const menuItems = [
    { text: "Home", icon: <Home />, path: "/home" },
    { text: "Applications", icon: <Assignment />, path: "/application" },
    { text: "Reports", icon: <BarChart />, path: "/reports" },
    ...(isAdmin
      ? [{ text: "Users", icon: <People />, path: "/adduser" }]
      : []),
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const handleMenuClick = (path) => {
    navigate(path);
    if (isMobile) setMobileOpen(false);
  };

  const toggleDrawer = () => {
    if (isMobile) setMobileOpen(!mobileOpen);
    else setCollapsed(!collapsed);
  };

  return (
    <div className="app-root">
      {/* === AppBar === */}
      <AppBar
        position="fixed"
        sx={{
          backgroundColor: "#2e7d32",
          color: "#fff",
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={toggleDrawer}
            sx={{ mr: 2 }}
          >
            <Menu />
          </IconButton>
          <img
            src={logo1}
            alt="Logo"
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              marginRight: 12,
            }}
          />
          <Typography variant="h6" noWrap component="div">
            Agriculture Fertilizer Monitoring System
          </Typography>
        </Toolbar>
      </AppBar>

      {/* === Sidebar === */}
      <Drawer
        variant={isMobile ? "temporary" : "permanent"}
        open={isMobile ? mobileOpen : true}
        onClose={() => setMobileOpen(false)}
        className={collapsed && !isMobile ? "collapsed" : ""}
        classes={{
          paper: `MuiDrawer-paper ${
            collapsed && !isMobile ? "collapsed" : ""
          }`,
        }}
        ModalProps={{ keepMounted: true }}
      >
        {/* Menu */}
        <List className="sidebar-menu">
          {menuItems.map((item) => (
            <ListItem
              button
              key={item.text}
              onClick={() => handleMenuClick(item.path)}
              className="menu-item"
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              {!collapsed && <ListItemText primary={item.text} />}
            </ListItem>
          ))}
        </List>

        {/* Dealer/Admin Footer Info */}
        <div className="sidebar-footer">
          <div className="user-info" 
            title={dealer?.shortName || userMobile}
          >
            <Avatar sx={{ width: 40, height: 40, bgcolor: "#2e7d32" }}>
              {dealer?.shortName?.charAt(0) || "U"}
            </Avatar>

            {!collapsed && (
              <div className="user-details">
                <span className="user-role">
                  {isAdmin ? "Admin" : "Dealer"}
                </span>
                <span className="user-name">
                  {dealer?.shortName || "Guest User"}
                </span>
                <span className="user-phone">
                  {dealer?.phone || userMobile}
                </span>
              </div>
            )}
          </div>

          <div className="logout-btn" onClick={handleLogout}>
            <Logout />
            {!collapsed && <span>Logout</span>}
          </div>
        </div>
      </Drawer>

      {/* === Content === */}
      <div
        className={`app-content ${
          collapsed && !isMobile ? "collapsed" : ""
        }`}
      >
        <div className="app-outlet">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
