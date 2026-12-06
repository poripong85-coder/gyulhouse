import Link from "next/link";
import { CATEGORIES, SORTS } from "@/lib/categories";
import type { SortId } from "@/lib/types";
import { ToneDot } from "./ToneDot";
import { chipClass } from "./ui";

interface Props {
  activeCategory?: string;
  query?: string;
  sort: SortId;
}

export function BrowseControls({ activeCategory, query, sort }: Props) {
  const href = (next: { category?: string; q?: string; sort?: SortId }) => {
    const params = new URLSearchParams();
    if (next.category) params.set("category", next.category);
    if (next.q) params.set("q", next.q);
    if (next.sort && next.sort !== "hot") params.set("sort", next.sort);
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  };

  return (
    <div className="flex flex-col gap-5">
      <form action="/" className="flex gap-2">
        {activeCategory && <input type="hidden" name="category" value={activeCategory} />}
        {sort !== "hot" && <input type="hidden" name="sort" value={sort} />}
        <input
          type="search"
          name="q"
          defaultValue={query ?? ""}
          placeholder="어떤 질문을 찾고 있나요?"
          className="w-full rounded-full border-[1.5px] border-line/35 bg-paper-card px-5 py-2.5 text-base outline-none transition placeholder:text-ink-faint focus:border-line"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-line px-5 py-2 font-hand text-lg font-bold text-paper-card hover:bg-ink"
        >
          찾기
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href={href({ q: query, sort })} className={chipClass(!activeCategory)}>
          전체
        </Link>
        {CATEGORIES.map((category) => (
          <Link
            key={category.id}
            href={href({ category: category.id, q: query, sort })}
            className={chipClass(activeCategory === category.id)}
          >
            <ToneDot tone={category.tone} />
            {category.label}
          </Link>
        ))}
      </div>

      <div className="flex gap-5 font-hand text-xl">
        {SORTS.map((option) => (
          <Link
            key={option.id}
            href={href({ category: activeCategory, q: query, sort: option.id })}
            className={
              sort === option.id
                ? "font-bold text-ink underline decoration-tangerine decoration-[3px] underline-offset-[6px]"
                : "text-ink-faint hover:text-ink"
            }
          >
            {option.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
