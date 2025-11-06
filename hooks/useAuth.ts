import { useCallback } from 'react';

/**
 * Authentication hook.
 * NOTE: Authentication is currently disabled for development. The hook always returns an authenticated state.
 * To re-enable, revert to the previous implementation that uses sessionStorage and checks the password.
 */
export const useAuth = () => {
    // The login/logout functions are kept to avoid breaking App.tsx, but they are stubs.
    const login = useCallback((password: string): boolean => true, []);
    const logout = useCallback(() => {
        // This is a no-op while authentication is disabled.
        console.log("Logout action triggered, but auth is disabled.");
    }, []);

    return { 
        isAuthenticated: true, 
        isLoading: false, 
        login, 
        logout 
    };
};
