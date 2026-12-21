import { Navigate, useLocation } from "react-router-dom";

const ProtectedRoute = ({ children, auth }) => {
//   const { auth } = useContext(AuthContext);
  const location = useLocation();
  if (!auth.refreshToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
else return children;
};

export default ProtectedRoute;

