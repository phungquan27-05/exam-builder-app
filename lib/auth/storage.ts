import * as SecureStore from 'expo-secure-store';

export const sessionStorage = {
  get: SecureStore.getItemAsync,
  set: SecureStore.setItemAsync,
  remove: SecureStore.deleteItemAsync,
};

export const preferenceStorage = sessionStorage;
