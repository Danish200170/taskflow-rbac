import { getFirebaseServices } from "./firebaseClient.js";
import { createFirebaseBackend } from "./firestoreRepository.js";
import { createDemoBackend } from "./demoRepository.js";
import { createAuthService } from "./authService.js";
import { createTaskService } from "./taskService.js";

export function createAppServices(customBackend = null) {
  let backend = customBackend;
  if (!backend) {
    const firebase = getFirebaseServices();
    backend = firebase
      ? createFirebaseBackend(firebase)
      : createDemoBackend({ persist: true });
  }

  return {
    mode: backend.mode,
    authService: createAuthService(backend.authRepo),
    taskService: createTaskService(backend.taskRepo),
  };
}
