import { Send as SendIcon, Trash as TrashIcon } from "lucide-react";
import { useState } from "react";
import { useStore } from "../store/store";
import { formatDateTime } from "../lib/datas";
import { MemberTag } from "./ui";
export function Comments({ entity }) {
  let { state, comments } = useStore(),
    [value, value2] = useState(``),
    value3 = state.comments
      .filter((entry) => entry.entityId === entity.id)
      .sort((item, item2) => item.at.localeCompare(item2.at));
  function value4() {
    if (value.trim()) {
      comments.add(entity, value);
      value2(``);
    }
  }
  return (
    <div className="border-t border-line pt-2 mt-3">
      <p className="label mb-2">Comentários</p>
      <ul className="space-y-2 mb-2">
        {value3.map((item) => (
          <li
            key={item.id}
            className={`text-sm p-2 border border-line ${item.by === state.me ? `ml-6` : `mr-6`}`}
          >
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <MemberTag uid={item.by} />
              <span className="flex items-center gap-1">
                <span className="num text-xs md:text-[11px] font-normal">
                  {formatDateTime(item.at)}
                </span>
                {item.by === state.me && (
                  <button
                    aria-label="Apagar comentário"
                    onClick={() => comments.remove(item.id)}
                  >
                    <TrashIcon size={12} strokeWidth={2.5} />
                  </button>
                )}
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words">{item.text}</p>
          </li>
        ))}
        {value3.length === 0 && (
          <li className="text-xs">Ninguém comentou ainda.</li>
        )}
      </ul>
      <div className="flex gap-2">
        <input
          className="field flex-1 min-w-0"
          placeholder="Escreva um comentário"
          maxLength={500}
          value={value}
          onChange={(event) => value2(event.target.value)}
          onKeyDown={(item) => item.key === `Enter` && value4()}
          aria-label="Novo comentário"
        />

        <button
          className="btn btn-sm btn-ink"
          aria-label="Enviar comentário"
          onClick={value4}
        >
          <SendIcon size={14} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
