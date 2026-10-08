# Secure Real-Time Chat Application (MERN Stack)

A high-performance, responsive full-stack real-time chat application built using React, Express, MongoDB (Mongoose), and Socket.io.

---

## Architectural Decisions

### 1. Socket.io Rooms vs. Global Broadcasts
* **Design Decision**: Individual WebSocket connections are grouped into dedicated rooms keyed by conversation ID (`socket.join(conversationId)`).
* **Rationale**: Broadcasting messages globally and filtering them on the client-side wastes substantial server outbound bandwidth and exposes message metadata to unauthorized users. Room-based isolation ensures that:
  - Message events are strictly distributed *only* to active sockets of authorized participants within that conversation.
  - Sockets join relevant rooms immediately upon selecting a conversation, keeping memory footprints small and scaling seamlessly to thousands of simultaneous chat rooms.

### 2. Reliable Offline Reconnection & State Sync
* **Design Decision**: Reconnection synchronization utilizes standard REST APIs as a fallback, rather than queuing WebSocket states in memory.
* **Rationale**: Sockets can disconnect due to tunnel timeouts or transient network loss. To prevent data gaps:
  - On `'connect'` or `'reconnect'` events, the client triggers a background API sync to fetch the latest conversations and missed messages using cursor-based pagination.
  - Handshake authentication occurs during *every* socket connection using the JWT payload, preventing unauthenticated clients from connecting.

### 3. Optimistic UI Updates & Reconciliation
* **Design Decision**: Messages sent by the user are immediately appended to the local message list using a unique temporary ID (`temp-timestamp`).
* **Rationale**:
  - The message is displayed in a loading state on the client side without waiting for network transport roundtrips, maintaining an instant, responsive feel.
  - When the server successfully saves the message to MongoDB and broadcasts it back via `message:new`, the client reconciles the state by finding the `tempId` and replacing it with the database-final message object (including the real MongoDB `_id` and formatted timestamp), removing any loading indicators.

### 4. Hybrid Auto-Adapting Storage
* **Design Decision**: The backend automatically attempts to connect to MongoDB Atlas if `MONGODB_URI` is provided in environment secrets. If not set, it seamlessly activates an in-memory fallback store pre-seeded with mock conversations.
* **Rationale**: This guarantees a functioning "it-just-works" demo in the sandboxed preview environment out of the box, while remaining 100% production-ready for MongoDB Atlas integration.

---

## Technical Specifications
- **Frontend State**: Zustand + Socket listeners
- **Encryption/Hashing**: Bcryptjs (10 rounds) + JWT handshakes
- **Cursor Pagination**: Querying `createdAt` dates instead of offset limits prevents duplicate message loads when new messages arrive.
