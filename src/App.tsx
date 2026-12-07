import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AppProvider } from "@/contexts/AppContext";
import { ProfileProvider } from "@/contexts/ProfileContext";
import { MainLayout } from "@/components/layout/MainLayout";
import { LocomotiveScrollWrapper } from "@/components/LocomotiveScrollWrapper";
import { PageLoading } from "@/components/shared/PageLoading";

// Home and NotFound load with the app; every other page is split into its own
// chunk and fetched the first time it's opened (smaller first download).
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
const Gallery = lazy(() => import("./pages/Gallery"));
const Shop = lazy(() => import("./pages/Shop"));
const Profile = lazy(() => import("./pages/Profile"));
const Calls = lazy(() => import("./pages/Calls"));
const Saved = lazy(() => import("./pages/Saved"));
const Inbox = lazy(() => import("./pages/Inbox"));
const Admin = lazy(() => import("./pages/Admin"));
const Workshelf = lazy(() => import("./pages/Workshelf"));
const ProjectEditor = lazy(() => import("./pages/ProjectEditor"));
const About = lazy(() => import("./pages/About"));
const ClusterView = lazy(() => import("./pages/ClusterView"));
const PublicProjectView = lazy(() => import("./pages/PublicProjectView"));

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <LocomotiveScrollWrapper>
        <MainLayout />
      </LocomotiveScrollWrapper>
    ),
    children: [
      { index: true, element: <Home /> },
      { path: "home", element: <Navigate to="/" replace /> },
      { path: "about", element: <About /> },
      { path: "discover", element: <Navigate to="/gallery" replace /> },
      { path: "gallery", element: <Gallery /> },
      { path: "shop", element: <Shop /> },
      { path: "profile", element: <Profile /> },
      { path: "profile/:userId", element: <Profile /> },
      { path: "cluster/:id", element: <ClusterView /> },
      { path: "calls", element: <Calls /> },
      { path: "workshelf", element: <Workshelf /> },
      { path: "saved", element: <Saved /> },
      { path: "inbox", element: <Inbox /> },
      { path: "project/:id/:tab?", element: <ProjectEditor /> },
      { path: "public/project/:id", element: <PublicProjectView /> },
      { path: "newproject", element: <Navigate to="/project/new" replace /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    path: "/admin",
    element: (
      <Suspense fallback={<PageLoading />}>
        <Admin />
      </Suspense>
    ),
  },
]);

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
    <TooltipProvider>
      <AppProvider>
        <ProfileProvider>
          <Toaster />
          <RouterProvider router={router} />
        </ProfileProvider>
      </AppProvider>
    </TooltipProvider>
  </ThemeProvider>
);

export default App;
