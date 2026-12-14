import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/auth/Login";
import AdminLogin from "../pages/auth/AdminLogin";
import Dashboard from "../pages/dashboard/Dashboard";
import Forum from "../pages/forum/Forum";
import Topic from "../pages/forum/Topic";
import Groups from "../pages/groups/Groups";
import StudyGroupRoom from "../pages/groups/StudyGroupRoom";
import Mentors from "../pages/mentors/Mentors";
import ForgotPassword from "../pages/auth/ForgotPassword";
import Register from "../pages/auth/Register";
import Profile from "../pages/profile/Profile";
import PublicProfile from "../pages/profile/PublicProfile";
import Users from "../pages/users/Users";
import Categories from "../pages/categories/Categories";
import Moderation from "../pages/admin/Moderation";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/forum" element={<Forum />} />
        <Route path="/forum/:topicId" element={<Topic />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/groups/:groupId/study" element={<StudyGroupRoom />} />
        <Route path="/mentors" element={<Mentors />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/users/:username" element={<PublicProfile />} />
        <Route path="/users" element={<Users />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/admin/reports" element={<Moderation />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  );
}
