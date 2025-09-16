### Issue: Need for 'Fund Me' Button

#### Description:
We need to implement a 'Fund Me' button that, when clicked by a connected user, performs the following actions:
1. Triggers the backend to send HBAR from a centralized wallet to the user's Hedera account.
2. Creates (associates) the user’s Hedera account if needed.
3. Sends a fund transfer (HBAR) to the user's account.
4. Supports minting and transferring of a simple ERC-20-like token.

#### Acceptance Criteria:
- The user can click the 'Fund Me' button and receive HBAR.
- New Hedera accounts are created and associated if necessary.
- Functionality for minting and transferring tokens is implemented.

#### Technical Context:
- The button will be connected to the backend service that handles the transfer of HBAR and token minting.
- Ensure that the backend can handle the logic of checking if a Hedera account exists or needs to be created.
- The process should be secure and efficient to prevent any misuse of the centralized wallet.

#### Backend Requirements:
- Implement API endpoints to handle the fund transfer and account creation.
- Ensure proper error handling and logging for the operations.
- Integrate with the Hedera SDK for HBAR transactions and token management.

---