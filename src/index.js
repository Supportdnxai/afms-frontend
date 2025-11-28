import React, { createContext, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";

// User context to store logged-in mobile
export const UserContext = createContext();

const Root = () => {
  const [userMobile, setUserMobile] = useState(null);
  return (
    <UserContext.Provider value={{ userMobile, setUserMobile }}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </UserContext.Provider>
  );
};

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<Root />);
