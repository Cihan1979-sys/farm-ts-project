import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n";
import Home from "@/pages/Home";
import AssetDetail from "@/pages/AssetDetail";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <I18nProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/asset/:symbol" element={<AssetDetail />} />
      </Routes>
      <Toaster position="top-right" richColors />
    </I18nProvider>
  );
}
