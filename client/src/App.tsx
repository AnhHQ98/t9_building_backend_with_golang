import { BrowserRouter, Routes, Route } from "react-router-dom";
import Transactions from "./pages/Transactions";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Transactions />} />
      </Routes>
    </BrowserRouter>
  );
}
