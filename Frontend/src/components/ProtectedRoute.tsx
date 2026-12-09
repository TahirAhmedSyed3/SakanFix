import {Navigate, Outlet} from "react-router-dom";
import useAuthStore from "../store/authStore";

function ProtectedRoute() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    const isLoading = useAuthStore((state) => state.isLoading);

    if (isLoading) {
        return <div>Checking authentication...</div>;
    }

      // If the user is not logged in, redirect to login.
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;