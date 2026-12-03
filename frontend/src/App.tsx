import { Route, Routes } from "react-router-dom";
import { PublicOnly, RequireAuth } from "./auth/guards";
import { AppShell } from "./components/layout/AppShell";
import { CategoriesPage } from "./pages/CategoriesPage";
import { CollectionDetailPage } from "./pages/CollectionDetailPage";
import { CollectionsPage } from "./pages/CollectionsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FavoritesPage } from "./pages/FavoritesPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PromptDetailPage } from "./pages/PromptDetailPage";
import { PromptEditorPage } from "./pages/PromptEditorPage";
import { PromptsPage } from "./pages/PromptsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="prompts" element={<PromptsPage />} />
          <Route path="prompts/new" element={<PromptEditorPage />} />
          <Route path="prompts/:id" element={<PromptDetailPage />} />
          <Route path="prompts/:id/edit" element={<PromptEditorPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:id" element={<CollectionDetailPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage standalone />} />
    </Routes>
  );
}
