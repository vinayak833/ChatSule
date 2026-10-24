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
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800/80 p-6 space-y-4 shrink-0 z-10 animate-fade-in relative shadow-md transition-colors duration-150">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Group Administration</h4>
        <button
          onClick={onClose}
          className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rename Group</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={editGroupName}
              onChange={(e) => setEditGroupName(e.target.value)}
              placeholder="New group name"
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-3 text-xs text-slate-850 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10"
            />
            <button
              onClick={onRenameGroup}
              className="px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Add Member</label>
          <div className="flex gap-2">
            <select
              value={newParticipantId}
              onChange={(e) => setNewParticipantId(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-3 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500"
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
              className="px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Members Directory</label>
        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
          {activeConversation.participants.map((p) => (
            <div
              key={p.id}
              className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl py-1 px-2.5 flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200"
            >
              <img
                src={p.avatar || getAnimalAvatar(p.name)}
                alt={p.name}
                className="h-5 w-5 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="font-semibold truncate max-w-[120px]">{p.name}</span>
              {activeConversation.groupAdmin === user?.id && p.id !== user?.id && (
                <button
                  onClick={() => onRemoveParticipant(p.id)}
                  className="text-slate-400 hover:text-rose-500 p-0.5 rounded transition cursor-pointer"
                  title="Remove Member"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              {p.id === activeConversation.groupAdmin && (
                <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/50 px-1 rounded uppercase">Admin</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          onClick={onLeaveGroup}
          className="py-1.5 px-4 bg-rose-50 border border-rose-200/60 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-xl transition cursor-pointer"
        >
          Leave Group Chat
        </button>
      </div>
    </div>
  );
}
