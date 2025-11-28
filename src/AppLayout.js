import React, { useState } from "react";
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
  const isMobile = useMediaQuery("(max-width: 768px)");
  const navigate = useNavigate();

  const userMobile = localStorage.getItem("userMobile");
  const role = localStorage.getItem("role"); // "admin" or "user"

  const user = {
    name: role === "admin" ? "Admin" : "User",
    phone: userMobile || "",
  };

  // Menu items (Add User only visible for admin)
  const menuItems = [
    { text: "Home", icon: <Home />, path: "/home" },
    { text: "Applications", icon: <Assignment />, path: "/application" },
    { text: "Reports", icon: <BarChart />, path: "/reports" },
  ];

  if (role === "admin") {
    menuItems.push({ text: "Add User", icon: <People />, path: "/adduser" });
  }

  const handleLogout = () => {
    localStorage.removeItem("userMobile");
    localStorage.removeItem("role");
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
      {/* Header / App Bar */}
      <AppBar
        position="fixed"
        sx={{
          backgroundColor: "#2e7d32",
          zIndex: 1201,
          transition: "left 0.3s ease, width 0.3s ease",
          left: collapsed ? 70 : 240,
          width: collapsed ? "calc(100% - 70px)" : "calc(100% - 240px)",
          "@media (max-width:768px)": {
            left: 0,
            width: "100%",
          },
        }}
      >
        <Toolbar>
          <IconButton color="inherit" onClick={toggleDrawer} sx={{ mr: 2 }}>
            <Menu />
          </IconButton>
          <img
            src={logo1}
            alt="Logo"
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              marginRight: 10,
            }}
          />
          <Typography variant="h6" noWrap component="div">
            Agriculture Fertilizer Monitoring System
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Sidebar Drawer */}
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

        <div className="sidebar-footer">
          <div className="user-info">
            <Avatar sx={{ width: 40, height: 40, bgcolor: "#2e7d32" }}>
              {user.name.charAt(0).toUpperCase()}
            </Avatar>
            {!collapsed && (
              <div className="user-details">
                <span className="user-name">{user.name}</span>
                <span className="user-phone">{user.phone}</span>
              </div>
            )}
          </div>
          <div className="logout-btn" onClick={handleLogout}>
            <Logout />
            {!collapsed && <span>Logout</span>}
          </div>
        </div>
      </Drawer>

      {/* Main Content */}
      <div
        className={`app-content ${
          collapsed && !isMobile ? "collapsed" : ""
        }`}
      >
        <Toolbar /> {/* to give space below AppBar */}
        <div className="app-outlet">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
