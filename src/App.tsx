import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import { Layout } from "@/components/layout/Layout";
import { ChartGeniePage } from "@/pages/ChartGeniePage";

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col">
                <Routes>
                    <Route path="/" element={<Layout />}>
            <Route index element={<ChartGeniePage />} />
            {/* Add other routes here as needed */}
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
