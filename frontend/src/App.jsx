import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { RequireAuth, PageSkeleton } from './components/Ui'
import { ErrorBoundary, Forbidden, NotFound, ServerError } from './pages/Errors'
import Home from './pages/Home'
import Schedule from './pages/Schedule'
import Screening from './pages/Screening'
import Browse from './pages/Browse'
import Discover from './pages/Discover'
import Weather from './pages/Weather'
import TmdbMovie from './pages/TmdbMovie'
import Movie from './pages/Movie'
import Watch from './pages/Watch'
import Person from './pages/Person'
import Lists from './pages/Lists'
import ListDetail from './pages/ListDetail'
import Watchlist from './pages/Watchlist'
import Feed from './pages/Feed'
import Profile from './pages/Profile'
import Nights from './pages/Nights'
import Night from './pages/Night'
const Cinemas = lazy(() => import('./pages/Cinemas'))
import Settings from './pages/Settings'
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail, AuthCallback } from './pages/Auth'
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminMovies = lazy(() => import('./pages/admin/Movies'))
const MovieForm = lazy(() => import('./pages/admin/MovieForm'))
const AdminScreenings = lazy(() => import('./pages/admin/Screenings'))
const AdminUsers = lazy(() => import('./pages/admin/Users'))
const AdminReviews = lazy(() => import('./pages/admin/Reviews'))
const AdminActivity = lazy(() => import('./pages/admin/Activity'))

export default function App() {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary resetKey={pathname}>
    <Suspense fallback={<div className="container page"><PageSkeleton /></div>}>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="screenings/:id" element={<Screening />} />
        <Route path="browse" element={<Browse />} />
        <Route path="discover" element={<Discover />} />
        <Route path="weather" element={<Weather />} />
        <Route path="discover/:tmdbId" element={<TmdbMovie />} />
        <Route path="movies/:id" element={<Movie />} />
        <Route path="watch/:id" element={<Watch />} />
        <Route path="people/:id" element={<Person />} />
        <Route path="lists" element={<Lists />} />
        <Route path="lists/:id" element={<ListDetail />} />
        <Route path="u/:username" element={<Profile />} />
        <Route path="cinemas" element={<Cinemas />} />

        <Route path="watchlist" element={<RequireAuth><Watchlist /></RequireAuth>} />
        <Route path="feed" element={<RequireAuth><Feed /></RequireAuth>} />
        <Route path="nights" element={<RequireAuth><Nights /></RequireAuth>} />
        <Route path="nights/:id" element={<RequireAuth><Night /></RequireAuth>} />
        <Route path="settings" element={<RequireAuth><Settings /></RequireAuth>} />

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="auth/callback" element={<AuthCallback />} />

        <Route path="verify-email" element={<VerifyEmail />} />
        <Route path="403" element={<Forbidden />} />
        <Route path="500" element={<ServerError />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="admin" element={<RequireAuth admin><AdminLayout /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="movies" element={<AdminMovies />} />
        <Route path="movies/new" element={<MovieForm />} />
        <Route path="movies/:id" element={<MovieForm />} />
        <Route path="screenings" element={<AdminScreenings />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="activity" element={<AdminActivity />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
