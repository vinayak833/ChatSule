import { X, UserPlus, Trash2 } from "lucide-react";
import { getAnimalAvatar } from "../../utils/avatar.js";

export default function GroupSettingsDrawer({
  isOpen,
  activeConversation,
  user,
  editGroupName,
  setEditGroupName,
  onRenameGroup,
  newParticipantId,
  setNewParticipantId,
  nonParticipants,
  onAddParticipant,
  onRemoveParticipant,
  onLeaveGroup,
  onClose
}) {
  if (!isOpen || activeConversation?.type !== "group") return null;

  return (
    <div className="glass-surface border-b border-white/30 dark:border-white/10 p-6 space-y-4 shrink-0 z-10 backdrop-blur-xl animate-in fade-in duration-200 relative shadow-md">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Group Administration</h4>
        <button
          onClick={onClose}
          className="text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-white/40 dark:hover:bg-slate-800/50 transition cursor-pointer btn-spring"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Rename Group</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={editGroupName}
              onChange={(e) => setEditGroupName(e.target.value)}
              placeholder="New group name"
              className="flex-1 glass-input rounded-xl py-2 px-3 text-xs text-slate-850 dark:text-white placeholder-slate-400 outline-none"
            />
            <button
              onClick={onRenameGroup}
              className="px-4 btn-cobalt btn-spring text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-sm shadow-indigo-500/20"
            >
              Save
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Add Member</label>
          <div className="flex gap-2">
            <select
              value={newParticipantId}
              onChange={(e) => setNewParticipantId(e.target.value)}
              className="flex-1 glass-input rounded-xl py-2 px-3 text-xs text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="">Select a user...</option>
              {nonParticipants.map((np) => (
                <option key={np.id} value={np.id}>
                  {np.name} ({np.email})
                </option>
              ))}
            </select>
            <button
              onClick={onAddParticipant}
              disabled={!newParticipantId}
              className="px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 disabled:opacity-40 cursor-pointer btn-spring shadow-sm shadow-emerald-500/20"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-white/20 dark:border-white/10">
        <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Members Directory</label>
        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
          {activeConversation.participants.map((p) => (
            <div
              key={p.id}
              className="glass-surface border border-white/30 dark:border-white/10 rounded-xl py-1 px-2.5 flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 backdrop-blur-md"
            >
              <img
                src={p.avatar || getAnimalAvatar(p.name)}
                alt={p.name}
                className="h-5 w-5 rounded-full object-cover border border-white/40 dark:border-white/10"
                referrerPolicy="no-referrer"
              />
              <span className="font-semibold truncate max-w-[120px]">{p.name}</span>
              {activeConversation.groupAdmin === user?.id && p.id !== user?.id && (
                <button
                  onClick={() => onRemoveParticipant(p.id)}
                  className="text-slate-400 hover:text-rose-500 p-0.5 rounded transition cursor-pointer btn-spring"
                  title="Remove Member"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              {p.id === activeConversation.groupAdmin && (
                <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1 rounded uppercase">Admin</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          onClick={onLeaveGroup}
          className="py-1.5 px-4 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl transition cursor-pointer btn-spring"
        >
          Leave Group Chat
        </button>
      </div>
    </div>
  );
}
