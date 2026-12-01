import { useState } from 'react';
import StatusBar from '../components/StatusBar';
import BottomNav from '../components/BottomNav';
import { ChevronRightIcon, InfoIcon } from '../components/Icons';
import { HELP_CATEGORIES, PUBLISHED_HELP_ITEMS, type HelpCategory, type HelpItem } from '../content/helpFaq';

type Filter = 'all' | HelpCategory;
const FILTERS: { id: Filter; label: string }[] = [{ id: 'all', label: '전체' }, ...HELP_CATEGORIES];

/** 답변 문단: '• '로 시작하는 연속된 줄은 목록으로 묶어 표시 (문구는 데이터 그대로) */
function Answer({ lines }: { lines: string[] }) {
  const blocks: (string | string[])[] = [];
  for (const line of lines) {
    if (line.startsWith('• ')) {
      const last = blocks.at(-1);
      if (Array.isArray(last)) last.push(line.slice(2));
      else blocks.push([line.slice(2)]);
    } else blocks.push(line);
  }
  return (
    <div className="space-y-2.5">
      {blocks.map((block, i) => Array.isArray(block) ? (
        <ul key={i} className="space-y-1.5 pl-1">
          {block.map((item, j) => (
            <li key={j} className="flex gap-2 text-[14px] leading-[1.7] text-[#35433C]">
              <span aria-hidden="true" className="mt-[10px] size-1.5 shrink-0 rounded-full bg-[#47795E]" />
              <span className="min-w-0 break-words">{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p key={i} className="break-words text-[14px] leading-[1.7] text-[#35433C]">{block}</p>
      ))}
    </div>
  );
}

function QuestionCard({ item, open, onToggle }: { item: HelpItem; open: boolean; onToggle: () => void }) {
  const panelId = 'help-answer-' + item.id;
  const buttonId = 'help-question-' + item.id;
  return (
    <div className="rounded-2xl bg-white shadow-sm">
      <h3>
        <button
          type="button"
          id={buttonId}
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-h-[56px] w-full items-start gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors active:bg-[#F4F7F6]"
        >
          <span aria-hidden="true" className="mt-px flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#47795E]/10 text-[12px] font-black text-[#47795E]">Q</span>
          <span className="min-w-0 flex-1 break-words pt-0.5 text-[14px] font-bold leading-snug text-[#222222]">{item.question}</span>
          <ChevronRightIcon size={18} className={`mt-0.5 shrink-0 text-[#6B7280] transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
        </button>
      </h3>
      {open && (
        <div id={panelId} role="region" aria-labelledby={buttonId} className="space-y-3 border-t border-[#EEF2F0] px-4 pb-4 pt-3.5">
          <Answer lines={item.answer} />
          {item.sources && item.sources.length > 0 && (
            <div className="rounded-xl bg-[#F4F7F6] px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#6B7280]">참고 자료</p>
              <ul className="mt-1 space-y-1">
                {item.sources.map(source => (
                  <li key={source.url} className="break-words text-[11px] leading-snug text-[#4B5563]">
                    {source.publisher}, <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#47795E] underline underline-offset-2">{source.title}</a>
                    {source.date ? ` (${source.date})` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function HelpScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) => setOpened(previous => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const categories = HELP_CATEGORIES.filter(category => filter === 'all' || category.id === filter);

  return (
    <div className="h-full flex flex-col bg-[#F4F7F6]">
      <div className="bg-white flex-shrink-0 border-b border-[#E8EDEB]">
        <StatusBar />
        <div className="px-5 pb-4">
          <h1 className="text-[22px] font-black text-[#222222]">도움말</h1>
          <p className="mt-1 break-words text-[13px] leading-snug text-[#6B7280]">복약 생활과 인터메디 이용에 대해 궁금한 점을 확인해 보세요.</p>
          <div role="group" aria-label="도움말 카테고리" className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                aria-pressed={filter === id}
                className={`min-h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                  filter === id ? 'bg-[#47795E] text-white shadow-sm' : 'bg-[#F4F7F6] text-[#6B7280]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pb-6 pt-4 space-y-6">
        {categories.map(category => {
          const items = PUBLISHED_HELP_ITEMS.filter(item => item.category === category.id);
          if (items.length === 0) return null;
          return (
            <section key={category.id} aria-label={category.label} className="space-y-2.5">
              {filter === 'all' && <h2 className="px-1 text-[15px] font-bold text-[#222222]">{category.label}</h2>}
              {items.map(item => (
                <QuestionCard key={item.id} item={item} open={opened.has(item.id)} onToggle={() => toggle(item.id)} />
              ))}
            </section>
          );
        })}

        <div className="flex gap-2 rounded-2xl bg-[#47795E]/5 p-3.5">
          <InfoIcon size={15} className="mt-0.5 shrink-0 text-[#47795E]" />
          <p className="break-words text-[12px] leading-snug text-[#47795E]">
            복약·보관 안내는 일반적인 정보예요. 정확한 복용 방법은 의사 또는 약사와 상의해 주세요.
          </p>
        </div>
      </div>

      <BottomNav active="help" />
    </div>
  );
}
