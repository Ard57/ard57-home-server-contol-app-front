import React, { createContext, useContext } from 'react';
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../firebase";
export interface MockUser {
  name: string;
}

export interface StatusResponse {
  status: 'active' | 'inactive';
  usersConnected: number;
  users: MockUser[];
}

const functions = getFunctions(app, "europe-central2");

const functionsApi = {
  connect: httpsCallable(functions, 'connect'),
  disconnect: httpsCallable(functions, 'disconnect'),
};

const FunctionsContext = createContext<typeof functionsApi | undefined>(undefined);

export const FunctionsProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  return (
    <FunctionsContext.Provider value={functionsApi}>
      {children}
    </FunctionsContext.Provider>
  );
};

export const useFunctions = () => {
  const context = useContext(FunctionsContext);
  if (context === undefined) {
    throw new Error('useFunctions must be used within a FunctionsProvider');
  }
  return context;
};