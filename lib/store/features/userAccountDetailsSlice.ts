import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UserAccountDetails {
  walletAddress: string | null;
}

const initialState: UserAccountDetails = {
  walletAddress: null,
};

const userAccountDetailsSlice = createSlice({
  name: 'userAccountDetails',
  initialState,
  reducers: {
    setWalletAddress: (state, action: PayloadAction<string | null>) => {
      state.walletAddress = action.payload;
    },
    clearWalletAddress: (state) => {
      state.walletAddress = null;
    },
  },
});

export const { setWalletAddress, clearWalletAddress } =
  userAccountDetailsSlice.actions;
export default userAccountDetailsSlice.reducer;
