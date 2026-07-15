import './index.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Timeline from './pages/Timeline';
import Profile from './pages/Profile';
import FriendsProfile from './pages/FriendsProfile';
import UpdateProfile from './pages/UpdateProfile';
import AddPost from './pages/AddPost';
import FollowList from './pages/FollowList';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/update-profile" element={<UpdateProfile />} />
        <Route path="/add-post" element={<AddPost />} />
        <Route path="/follow-list" element={<FollowList />} />
        <Route path="/profile/:username" element={<FriendsProfile />} />
        <Route path="/" element={<Navigate to="/timeline" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
