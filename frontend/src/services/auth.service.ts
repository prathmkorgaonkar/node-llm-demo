import api from "./api";

export interface RegisterPayload {
    email: string;
    password: string;
}

export interface LoginPayload {
    email: string;
    password: string;
}

export interface AuthResponse {
    message: string;
    token: string;
    user: {
        id: string;
        email: string;
    };
}

export const registerUser = async (payload: RegisterPayload): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/register", payload);

    return response.data;
};

export const loginUser = async (payload: LoginPayload): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
        "/api/auth/login", payload);

    return response.data;
};