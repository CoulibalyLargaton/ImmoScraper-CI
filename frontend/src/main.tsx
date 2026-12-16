import { createRoot } from "react-dom/client";
import App from "./App";
import { configureApiBaseUrl } from "@/lib/api";
import "./index.css";

configureApiBaseUrl();

createRoot(document.getElementById("root")!).render(<App />);
