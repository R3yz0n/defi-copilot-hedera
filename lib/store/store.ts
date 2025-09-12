import { configureStore } from '@reduxjs/toolkit';
import userAccountDetailsReducer from './features/userAccountDetailsSlice';

export const makeStore = () => {
  return configureStore({
    reducer: {
      userAccountDetails: userAccountDetailsReducer,
    },
  });
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
