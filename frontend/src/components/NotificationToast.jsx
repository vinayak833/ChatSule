import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare } from 'lucide-react';
import { useChatStore } from '../store/chatStore.js';
import { useUIStore } from '../store/uiStore.js';

export default function NotificationToast() {
  const { notifications, selectConversation } = useChatStore();
  const { notificationPreviewEnabled } = useUIStore();

  const handleToastClick = (conversationId) => {
    selectConversation(conversationId);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {notifications.map((n) => {
          const displaySender = notificationPreviewEnabled ? (n.payload.senderName || 'someone') : 'Someone';
          const displayText = notificationPreviewEnabled ? n.payload.text : 'New Message';

          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.2 } }}
              className="pointer-events-auto glass-surface text-slate-800 dark:text-white rounded-2xl shadow-2xl border border-white/40 dark:border-white/10 p-4 flex gap-3.5 cursor-pointer hover:bg-white/75 dark:hover:bg-slate-800/80 transition backdrop-blur-2xl spring-tactile"
              onClick={() => n.payload.conversationId && handleToastClick(n.payload.conversationId)}
            >
              <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl p-2 h-10 w-10 flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/30">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">New Message from {displaySender}</p>
                <p className="text-sm font-bold truncate mt-0.5 text-slate-900 dark:text-slate-100">{displayText}</p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
