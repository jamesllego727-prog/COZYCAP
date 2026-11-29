// Local demo adapter. Replace this provider with an authenticated messaging adapter
// when a trusted backend is available. LocalStorage is not private or cross-user storage.
window.SocialService = (() => {
  const demoEnabled = () => window.COZY_CONFIG?.environment === "development";

  return {
    isDemoEnabled: demoEnabled,
    canSend: demoEnabled,
    messages(account, conversationId) {
      return account?.chats?.[conversationId] || [];
    },
    send(account, conversationId, text, replyTo = null) {
      if (!demoEnabled() || !account || !conversationId || !text) return false;
      account.chats ||= {};
      account.chats[conversationId] ||= [];
      account.chats[conversationId].push({
        id: `message-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        from: "me",
        senderId: account.email,
        recipientId: conversationId,
        text,
        replyTo,
        time: Date.now(),
        read: false
      });
      return true;
    },
    deleteMessage(account, conversationId, index) {
      const messages = account?.chats?.[conversationId];
      const message = messages?.[index];
      if (!demoEnabled() || !message || message.from !== "me") return false;
      messages.splice(index, 1);
      return true;
    },
    deleteConversation(account, conversationId) {
      if (!demoEnabled() || !account?.chats?.[conversationId]) return false;
      delete account.chats[conversationId];
      if (account.unread) delete account.unread[conversationId];
      return true;
    }
  };
})();
