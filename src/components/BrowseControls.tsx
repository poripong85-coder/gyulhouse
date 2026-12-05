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
          className="w-full rounded-full border-[1.5px] border-paper-line bg-paper-card px-5 py-3 text-[15px] outline-none transition placeholder:text-ink-faint focus:border-taupe"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-face px-5 py-3 text-sm font-medium text-paper-card hover:bg-ink"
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

      <div className="flex gap-5 border-b-[1.5px] border-paper-line text-[15px]">
        {SORTS.map((option) => (
          <Link
            key={option.id}
            href={href({ category: activeCategory, q: query, sort: option.id })}
            className={`-mb-[1.5px] border-b-[2.5px] pb-2.5 ${
              sort === option.id
                ? "border-face font-medium text-ink"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {option.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
