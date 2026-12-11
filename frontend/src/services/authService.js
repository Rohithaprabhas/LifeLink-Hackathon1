
import api from "./api";

// LOGIN

export const loginUser = async (email, password, role) => {
  const response = await api.post("/auth/login", {
    email,
    password,
    role,
  });

  const data = response.data;

  localStorage.setItem(
    "lifelink_access_token",
    data.access_token
  );

  localStorage.setItem(
    "lifelink_user",
    JSON.stringify(data.user)
  );

  return data;
};

// REGISTER

export const registerUser = async (userData) => {
  const response = await api.post(
    "/auth/register",
    userData
  );

  return response.data;
};

// GET CURRENT USER

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");

  return response.data;
};

// GET STORED USER

export const getStoredUser = () => {
  try {
    const user = localStorage.getItem("lifelink_user");

    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

// CHECK TOKEN

export const isAuthenticated = () => {
  return Boolean(
    localStorage.getItem("lifelink_access_token")
  );
};

// LOGOUT

export const logoutUser = () => {
  localStorage.removeItem("lifelink_access_token");
  localStorage.removeItem("lifelink_user");
};
