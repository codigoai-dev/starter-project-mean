// What a page can read: readonly page = inject<PageContext<MyData>>(PAGE);
import { InjectionToken } from '@angular/core';

export type PageContext<Data = unknown> = { data: Data; params: Record<string, string>; user: { name: string; role?: string } | null };
export const PAGE = new InjectionToken<PageContext<any>>('page');

// A page exports `metadata`, or `meta(props)` when the title comes from its data.
export type Metadata = { title?: string; description?: string; indexable?: boolean };
