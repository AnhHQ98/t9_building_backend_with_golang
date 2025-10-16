import React from "react";
import ReactDOM from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";

import "./index.css"; // nếu không có file này thì giữ nguyên cũng không sao

// Pages
import TransactionsPage from "./pages/Transactions";
import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";

// Fallback khi route lỗi (tránh màn "Unexpected Application Error")
function AppError() {
  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
        404 Not Found
      </h1>
      <div>Trang bạn truy cập không tồn tại.</div>
      <a href="/" style={{ color: "#60a5fa" }}>Về trang chính</a>
    </div>
  );
}

const router = createBrowserRouter([
  { path: "/", element: <TransactionsPage />, errorElement: <AppError /> },
  { path: "/login", element: <LoginPage />, errorElement: <AppError /> },
  { path: "/register", element: <RegisterPage />, errorElement: <AppError /> },
  { path: "*", element: <AppError /> },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
