import React from "react";
import { Outlet } from "react-router-dom";
import { Header } from "@/components/layout/Header";
// import { Footer } from "@/components/layout/Footer"; // Assuming Footer will be implemented later

export const Layout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 md:px-6 py-8">
        <Outlet />
      </main>
      
    </div>
  );
};