import bcrypt from 'bcryptjs';
import { DbService } from '../services/db.service.js';

async function runTests() {
  console.log('🧪 [TESTS] Beginning Chat Application Persistence Tests...');
  let testsFailed = 0;
  let testsPassed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      testsPassed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      testsFailed++;
    }
  }

  try {
    // Force in-memory database to keep tests clean and fast
    await DbService.connect();

    // 1. Test User Creation
    const testEmail = `tester-${Date.now()}@example.com`;
    const user = await DbService.createUser('Test User', testEmail, 'password123');
    assert(user && user.name === 'Test User', 'User creation should return the newly created user profile.');
    assert(user.email === testEmail, 'User profile should store the email accurately.');

    // 2. Test User Login Verification
    const loggedInUser = await DbService.findUserByEmail(testEmail);
    assert(!!loggedInUser, 'Should retrieve stored user by email.');

    const isMatch = await bcrypt.compare('password123', loggedInUser.passwordHash);
    assert(isMatch, 'Stored bcrypt hash should match correct password.');

    const isWrongMatch = await bcrypt.compare('wrongpassword', loggedInUser.passwordHash);
    assert(!isWrongMatch, 'Stored bcrypt hash should reject incorrect password.');

    // 3. Test Conversation Creation
    const otherUser = await DbService.createUser('Alice', 'alice@example.com', 'password123');
    const conversation = await DbService.createConversation('direct', [user.id, otherUser.id]);
    assert(conversation && conversation.type === 'direct', 'Should successfully create a direct conversation.');
    assert(conversation.participants.includes(user.id) || conversation.participants.some((p) => p.id === user.id), 'Self should be in the participant list.');

    // 4. Test Message Persistence
    const msg1 = await DbService.createMessage(conversation.id, user.id, 'Hello Alice!');
    assert(msg1 && msg1.content === 'Hello Alice!', 'Message creation should successfully persist content.');
    assert(msg1.senderId === user.id, 'Message sender ID should be correct.');

    // Send a second message for pagination checks
    await new Promise(resolve => setTimeout(resolve, 50));
    const msg2 = await DbService.createMessage(conversation.id, otherUser.id, 'Hi Tester!');

    // 5. Test Message Pagination
    const fetchedMessages = await DbService.getMessages(conversation.id, 10);
    assert(fetchedMessages.length === 2, 'Should retrieve all messages from conversation history.');
    assert(fetchedMessages[0].content === 'Hello Alice!', 'Chronological sorting should place earlier messages first.');
    assert(fetchedMessages[1].content === 'Hi Tester!', 'Latest messages should be appended last.');

    // Cursor-based pagination check
    const paginated = await DbService.getMessages(conversation.id, 1, msg2.createdAt);
    assert(paginated.length === 1, 'Cursor pagination should correctly filter messages before the last seen anchor.');
    assert(paginated[0].id === msg1.id, 'Cursor pagination should return the correct previous message.');

    // 6. Test Read Receipts
    const unreadMessagesBefore = fetchedMessages.filter(m => !m.readBy.includes(otherUser.id));
    assert(unreadMessagesBefore.length > 0, 'Messages should initially be unread by other participant.');

    await DbService.markMessagesAsRead(conversation.id, otherUser.id);
    const updatedMessages = await DbService.getMessages(conversation.id, 10);
    const unreadMessagesAfter = updatedMessages.filter(m => !m.readBy.includes(otherUser.id));
    assert(unreadMessagesAfter.length === 0, 'Marking messages as read should populate participant ID in readBy arrays.');

    console.log(`\n🎉 [TESTS COMPLETED] Passed: ${testsPassed}, Failed: ${testsFailed}`);
  } catch (err) {
    console.error('💥 [TEST CRASHED] Uncaught error running tests:', err.message);
    testsFailed++;
  }

  if (testsFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

// Check if run directly
if (process.argv[1]?.includes('runTests')) {
  runTests();
}
