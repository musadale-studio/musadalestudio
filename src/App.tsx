import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AppProvider } from "@/contexts/AppContext";
import { ProfileProvider } from "@/contexts/ProfileContext";
import { MainLayout } from "@/components/layout/MainLayout";
import { LocomotiveScrollWrapper } from "@/components/LocomotiveScrollWrapper";

// Pages
import Home from "./pages/Home";
import Gallery from "./pages/Gallery";
import Shop from "./pages/Shop";
import Profile from "./pages/Profile";
import Calls from "./pages/Calls";
import Saved from "./pages/Saved";
import Inbox from "./pages/Inbox";
import Admin from "./pages/Admin";
import Workshelf from "./pages/Workshelf";
import ProjectEditor from "./pages/ProjectEditor";
import About from "./pages/About";
import NotFound from "./pages/NotFound";
import ClusterView from "./pages/ClusterView";
import PublicProjectView from "./pages/PublicProjectView";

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
    element: <Admin />,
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
