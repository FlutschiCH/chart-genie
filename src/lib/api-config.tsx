import { createContext, useContext, useState, useEffect } from "react";

const API_ENDPOINTS = [
  { label: "Railway", url: "https://cobuild.up.railway.app" },
  {
    label: "Railway Dev",
    url: "https://cobuild-dev-production.up.railway.app",
  },
  { label: "Ngrok", url: "https://hamza-ungallant-dishonestly.ngrok-free.dev" },
  {
    label: "CodeServer",
    url: "https://code-server-production-2bb8.up.railway.app/proxy/8051",
  },
] as const;

type Endpoint = (typeof API_ENDPOINTS)[number];

interface ApiConfigContextType {
  endpoint: Endpoint;
  setEndpoint: (ep: Endpoint) => void;
  restoreSavedEndpoint: () => void;
  apiBase: string;
  endpoints: readonly Endpoint[];
}

const ApiConfigContext = createContext<ApiConfigContextType | null>(null);

export const useApiConfig = () => {
  const ctx = useContext(ApiConfigContext);
  if (!ctx)
    throw new Error("useApiConfig must be used within ApiConfigProvider");
  return ctx;
};

export const ApiConfigProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [endpoint, setEndpointState] = useState<Endpoint>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("cobuild_api_endpoint");
      if (saved) {
        const found = API_ENDPOINTS.find((e) => e.url === saved);
        if (found) return found;
      }
    }
    return API_ENDPOINTS[0];
  });

  const setEndpoint = (ep: Endpoint) => {
    setEndpointState(ep);
    localStorage.setItem("cobuild_api_endpoint", ep.url);
  };

  const restoreSavedEndpoint = () => {
    const saved = localStorage.getItem("cobuild_api_endpoint");
    if (saved) {
      const found = API_ENDPOINTS.find((e) => e.url === saved);
      if (found) setEndpointState(found);
    }
  };

  return (
    <ApiConfigContext.Provider
      value={{
        endpoint,
        setEndpoint,
        restoreSavedEndpoint,
        apiBase: endpoint.url,
        endpoints: API_ENDPOINTS,
      }}
    >
      {children}
    </ApiConfigContext.Provider>
  );
};
