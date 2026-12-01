import { limit } from "firebase/firestore";
import { Bell as BellIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { describeEvent, formatDateTime } from "../components/DetalhesItem";
import { MemberTag, Modal } from "../components/ui";
import { goalBalance, weekOverspend, weeklyPlan } from "../lib/calculos";
import { addDays, monthOf, today } from "../lib/datas";
import { useMonth } from "../store/mes";
import { useMemberName, useMonthData, useStore } from "../store/store";
import { limitTargetName, limitUsage, useSpending } from "./limites";
export const NOTICE_COLLECTIONS = {
  billOccurrence: `contas`,
  bill: `contas`,
  expense: `gastos`,
  income: `entradas`,
  goal: `metas`,
  goalMovement: `metas`,
};
export function buildNotices(item) {
  let items = [],
    value = addDays(item.today, 1),
    value2 = monthOf(item.today);
  for (let item2 of item.billOccurrences)
    item2.deletedAt ||
      item2.viaCard ||
      item2.status === `paid` ||
      (item2.dueDate < item.today && item2.month <= value2
        ? items.push({
            key: `late:${item2.id}`,
            kind: `late`,
            text: `${item2.name} está atrasada (venceu ${item2.dueDate.slice(8)}/${item2.dueDate.slice(5, 7)})`,
            page: `contas`,
            month: item2.month,
          })
        : (item2.dueDate === item.today || item2.dueDate === value) &&
          items.push({
            key: `due:${item2.id}`,
            kind: `due`,
            text: `${item2.name} vence ${item2.dueDate === item.today ? `hoje` : `amanhã`}`,
            page: `contas`,
            month: item2.month,
          }));
  if (item.week && item.week.over > 0) {
    items.push({
      key: `week:${item.week.month}:${item.week.index}`,
      kind: `week`,
      text: `Passaram do valor da semana ${item.week.index}`,
      page: ``,
      month: item.week.month,
    });
  }
  for (let limit2 of item.limits)
    limit2.level !== `ok` &&
      items.push({
        key: `limit:${limit2.target}:${limit2.month}:${limit2.level}`,
        kind: `limit`,
        text:
          limit2.level === `over`
            ? `${limit2.label} passou do limite (${limit2.percent}%)`
            : `${limit2.label} chegou a ${limit2.percent}% do limite`,
        page: `analise`,
        month: limit2.month,
      });
  for (let item2 of item.goalsReached)
    items.push({
      key: `goal:${item2.id}`,
      kind: `goal`,
      text: `Meta ${item2.name} atingida 🎉`,
      page: `metas`,
    });
  let value3 = addDays(item.today, -(item.days ?? 14)),
    items2 = [];
  for (let item2 of item.comments)
    item2.by === item.me ||
      item2.at.slice(0, 10) < value3 ||
      items2.push({
        key: `c:${item2.id}`,
        kind: `comment`,
        text: `comentou em ${item2.entityLabel}: “${item2.text}”`,
        at: item2.at,
        by: item2.by,
        page: item2.page,
        month: item2.month,
      });
  for (let item2 of item.history)
    item2.by === item.me ||
      item2.at.slice(0, 10) < value3 ||
      item2.entity === `category` ||
      (item2.entity === `billOccurrence` && item2.action === `create`) ||
      items2.push({
        key: `h:${item2.id}`,
        kind: `activity`,
        text: ``,
        at: item2.at,
        by: item2.by,
        history: item2,
        page: NOTICE_COLLECTIONS[item2.entity] ?? ``,
      });
  items2.sort((item2, item3) => (item3.at ?? ``).localeCompare(item2.at ?? ``));
  return [...items, ...items2].slice(0, 60);
}
export function countUnseen(item, item2) {
  let value = new Set(item2 ?? []);
  return item.filter((item3) => !value.has(item3.key)).length;
}
export function mergeSeen(item, item2, item3 = 300) {
  let items = [...item.map((item4) => item4.key), ...(item2 ?? [])];
  return [...new Set(items)].slice(0, item3);
}
export function useNotices() {
  let { state } = useStore(),
    value = today(),
    value2 = monthOf(value),
    value3 = useMonthData(value2),
    { spent, limits } = useSpending(value2);
  return useMemo(() => {
    let items = value3.data.expenses.filter(
        (item) => !item.deletedAt && !item.fundedByGoal,
      ),
      value4 = weekOverspend(
        weeklyPlan(value3.available.couple, value2, items, value),
        value3.available.couple,
      );
    return buildNotices({
      me: state.me,
      today: value,
      history: state.history,
      comments: state.comments,
      billOccurrences: state.billOccurrences,
      limits: [...limits.values()].map((event) => ({
        target: event.target,
        label: limitTargetName(event.target, state.categories),
        month: value2,
        ...limitUsage(spent.get(event.target) ?? 0, event.amountCents),
      })),
      week: {
        over: value4.over,
        index: value4.index,
        month: value2,
      },
      goalsReached: state.goals
        .filter((item) => !item.deletedAt && item.status === `active`)
        .filter(
          (item) =>
            goalBalance(
              state.goalMovements.filter(
                (movement) => movement.goalId === item.id,
              ),
            ) >= item.targetCents,
        )
        .map((item) => ({
          id: item.id,
          name: item.name,
        })),
    });
  }, [state, value3, spent, limits, value2, value]);
}
export const NOTICE_ICONS = {
  late: `!`,
  due: `⏰`,
  week: `!`,
  limit: `!`,
  goal: `🎉`,
  comment: `💬`,
  activity: `•`,
};
export function NoticesBell() {
  let { state, setPrefs } = useStore(),
    value = useNotices(),
    [isOpen, isOpen2] = useState(false),
    value2 = countUnseen(value, state.prefs.seenNotices),
    [value3, value4] = useState(new Set());
  function value5() {
    value4(new Set(state.prefs.seenNotices ?? []));
    isOpen2(true);
    if (value2 > 0) {
      setPrefs({
        seenNotices: mergeSeen(value, state.prefs.seenNotices),
      });
    }
  }
  return (
    <>
      <button
        className="btn !p-0 size-11 relative"
        aria-label={value2 ? `Avisos: ${value2} novos` : `Avisos`}
        onClick={value5}
      >
        <BellIcon size={16} strokeWidth={2.5} />
        {value2 > 0 && (
          <span
            className="absolute -top-2 -right-2 danger text-xs md:text-[10px] font-bold num min-w-[18px] h-[18px] px-1 flex items-center justify-center border border-line"
            aria-hidden="true"
          >
            {value2 > 9 ? `9+` : value2}
          </span>
        )}
      </button>
      {isOpen && (
        <NoticesDialog
          notices={value}
          seenBefore={value3}
          onClose={() => isOpen2(false)}
        />
      )}
    </>
  );
}
export function NoticesDialog({ notices, seenBefore, onClose }) {
  let value = useMemberName(),
    { setMonth } = useMonth(),
    value2 = useNavigate();
  function value3(month) {
    if (month.month) {
      setMonth(month.month);
    }
    if (month.page) {
      value2(`/${month.page}`);
    } else {
      value2(`/`);
    }
    onClose();
  }
  return (
    <Modal title="Avisos" onClose={onClose}>
      {notices.length === 0 && (
        <p className="text-sm">
          Nada por aqui. Quando houver conta vencendo, limite perto ou novidade
          do seu parceiro(a), aparece aqui.
        </p>
      )}
      <ul className="space-y-1">
        {notices.map((item) => {
          let value4 = !seenBefore.has(item.key),
            value5 =
              item.kind === `late` ||
              item.kind === `week` ||
              (item.kind === `limit` && item.text.includes(`passou`));
          return (
            <li key={item.key}>
              <button
                className={`w-full text-left p-2 border border-line text-sm flex gap-2 ${value5 ? `danger` : ``} ${value4 && !value5 ? `selected` : ``}`}
                onClick={() => value3(item)}
              >
                <span className="w-5 shrink-0 font-bold" aria-hidden="true">
                  {NOTICE_ICONS[item.kind]}
                </span>
                <span className="flex-1 min-w-0">
                  {item.by && item.kind === `comment` && (
                    <MemberTag uid={item.by} />
                  )}
                  {` `}
                  {item.history ? (
                    <>
                      {describeEvent(item.history, value)}
                      {` `}
                      {![`clone`, `import`].includes(item.history.action) && (
                        <b>“{item.history.entityLabel}”</b>
                      )}
                    </>
                  ) : (
                    item.text
                  )}
                  {item.at && (
                    <span className="block num text-xs md:text-[11px] font-normal">
                      {formatDateTime(item.at)}
                    </span>
                  )}
                </span>
                {value4 && <span className="sr-only">novo</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
