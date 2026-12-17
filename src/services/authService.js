import {
  AppError,
  isValidRole,
  validateCredentials,
} from "../domain/rbac.js";

export function createAuthService(authRepo) {
  return {
    async signIn(email, password) {
      validateCredentials({ email, password });
      return authRepo.signInWithEmail(email, password);
    },

    async signUp({ name, email, password, role }) {
      const trimmedName = typeof name === "string" ? name.trim() : "";
      if (!trimmedName || trimmedName.length > 120) {
        throw new AppError(
          "VALIDATION_ERROR",
          "Full name is required (1 to 120 characters)."
        );
      }
      validateCredentials({ email, password });
      if (!isValidRole(role)) {
        throw new AppError(
          "VALIDATION_ERROR",
          "Please choose a valid role: Manager, Product Manager, or Employee."
        );
      }
      return authRepo.signUpWithEmail({
        name: trimmedName,
        email,
        password,
        role,
      });
    },

    async signOut() {
      return authRepo.signOut();
    },

    subscribe(callback) {
      return authRepo.subscribeAuthState(callback);
    },
  };
}
