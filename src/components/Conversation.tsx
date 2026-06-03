import { Icon } from "./Icon";
import { Avatar } from "./Avatar";
import { sendMessage } from "@/app/messages/actions";

export type ConvMessage = {
  id: string;
  name: string;
  role: "admin" | "writer";
  you: boolean;
  time: string;
  body: string;
};

// Per-item conversation thread + composer. Posting goes through the
// sendMessage server action (RLS-guarded).
export function Conversation({
  messages,
  itemId,
  redirectTo,
  meName,
}: {
  messages: ConvMessage[];
  itemId: string;
  redirectTo: string;
  meName: string;
}) {
  return (
    <div className="panel">
      <div className="panel__hd">
        <h3>Conversation</h3>
        <div className="panel__sp" />
        <span className="faint text-wf-sm">{messages.length} messages</span>
      </div>
      <div className="panel__bd stack" style={{ paddingTop: 2, paddingBottom: 6 }}>
        {messages.length === 0 && (
          <p className="faint py-2 text-wf-base">No messages yet.</p>
        )}
        {messages.map((m) => (
          <div className="msg" key={m.id}>
            <Avatar name={m.name} />
            <div className="msg__main">
              <div className="msg__hd">
                <span className="msg__name">{m.you ? "You" : m.name}</span>
                <span className={`rolepill rolepill--${m.role}`}>{m.role}</span>
                <span className="msg__time">{m.time}</span>
              </div>
              <div className="msg__body">{m.body}</div>
            </div>
          </div>
        ))}

        <form action={sendMessage} className="composer">
          <Avatar name={meName} />
          <input type="hidden" name="item_id" value={itemId} />
          <input type="hidden" name="redirect_to" value={redirectTo} />
          <input
            type="text"
            name="body"
            placeholder="Write a message…"
            className="field"
            autoComplete="off"
          />
          <button type="submit" className="btn btn--primary btn--sm">
            <Icon name="send" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
