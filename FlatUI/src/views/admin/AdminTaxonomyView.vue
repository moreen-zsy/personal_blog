<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { Check, Pencil, Trash2, X } from "@lucide/vue";
import { categoryApi, tagApi, bookCategoryApi, type BookCategory } from "@/lib/taxonomyApi";
import type { CategoryRef, TagRef } from "@/lib/articleApi";
import { apiErrorMessage } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";

/**
 * 分类 / 标签管理（管理员）
 * 三个面板：文章分类、文章标签、书籍分类
 */
const authStore = useAuthStore();
const queryClient = useQueryClient();

type Tab = "category" | "tag" | "bookCategory";
const tab = ref<Tab>("category");

const tabs = [
  { key: "category", label: "文章分类" },
  { key: "tag", label: "文章标签" },
  { key: "bookCategory", label: "书籍分类" },
] as const;

/* ------------------------------ 查询 ------------------------------ */

const { data: categories, isPending: categoriesPending } = useQuery({
  queryKey: qk.category.list,
  queryFn: async () => (await categoryApi.list()).data,
  enabled: computed(() => authStore.isAdmin),
});

const { data: tags, isPending: tagsPending } = useQuery({
  queryKey: qk.tag.list,
  queryFn: async () => (await tagApi.list(1, 100)).data,
  enabled: computed(() => authStore.isAdmin),
});

const { data: bookCategories, isPending: bookCategoriesPending } = useQuery({
  queryKey: qk.category.book,
  queryFn: async () => (await bookCategoryApi.list()).data,
  enabled: computed(() => authStore.isAdmin),
});

/* ------------------------------ 文章分类 ------------------------------ */

const categoryForm = reactive({ id: null as number | null, name: "", description: "" });
const categorySaving = ref(false);

const categoryMutation = useMutation({
  mutationFn: async () => {
    const payload = {
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim() || undefined,
    };
    if (categoryForm.id) return categoryApi.update(categoryForm.id, payload);
    return categoryApi.create(payload);
  },
  onSuccess: () => {
    toast.success(categoryForm.id ? "分类已更新" : "分类已创建");
    resetCategoryForm();
    queryClient.invalidateQueries({ queryKey: qk.category.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function resetCategoryForm() {
  categoryForm.id = null;
  categoryForm.name = "";
  categoryForm.description = "";
}

function editCategory(row: CategoryRef) {
  categoryForm.id = row.id;
  categoryForm.name = row.name;
  categoryForm.description = row.description ?? "";
}

function saveCategory() {
  if (!categoryForm.name.trim()) return toast.error("分类名称不能为空");
  categorySaving.value = true;
  categoryMutation
    .mutateAsync()
    .catch(() => undefined)
    .finally(() => {
      categorySaving.value = false;
    });
}

const removeCategoryMutation = useMutation({
  mutationFn: (id: number) => categoryApi.remove(id),
  onSuccess: () => {
    toast.success("分类已删除");
    queryClient.invalidateQueries({ queryKey: qk.category.all });
    // 分类删除后，其下标签会被置为未归类
    queryClient.invalidateQueries({ queryKey: qk.tag.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function removeCategory(row: CategoryRef) {
  if (!window.confirm(`删除分类「${row.name}」？分类下的文章会变为未分类。`)) return;
  removeCategoryMutation.mutate(row.id);
}

/* ------------------------------ 文章标签 ------------------------------ */

const tagForm = reactive({ id: null as number | null, name: "", color: "", categoryId: null as number | null });
const tagSaving = ref(false);

const tagMutation = useMutation({
  mutationFn: async () => {
    const payload = {
      name: tagForm.name.trim(),
      color: tagForm.color.trim() || undefined,
      categoryId: tagForm.categoryId,
    };
    if (tagForm.id) return tagApi.update(tagForm.id, payload);
    return tagApi.create(payload as { name: string; color?: string; categoryId: number });
  },
  onSuccess: () => {
    toast.success(tagForm.id ? "标签已更新" : "标签已创建");
    resetTagForm();
    queryClient.invalidateQueries({ queryKey: qk.tag.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function resetTagForm() {
  tagForm.id = null;
  tagForm.name = "";
  tagForm.color = "";
  tagForm.categoryId = null;
}

function editTag(row: TagRef) {
  tagForm.id = row.id;
  tagForm.name = row.name;
  tagForm.color = row.color ?? "";
  tagForm.categoryId = row.categoryId ?? null;
}

function saveTag() {
  if (!tagForm.name.trim()) return toast.error("标签名称不能为空");
  if (!tagForm.categoryId) return toast.error("请选择标签所属分类");
  tagSaving.value = true;
  tagMutation
    .mutateAsync()
    .catch(() => undefined)
    .finally(() => {
      tagSaving.value = false;
    });
}

const removeTagMutation = useMutation({
  mutationFn: (id: number) => tagApi.remove(id),
  onSuccess: () => {
    toast.success("标签已删除");
    queryClient.invalidateQueries({ queryKey: qk.tag.all });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function removeTag(row: TagRef) {
  if (!window.confirm(`删除标签「${row.name}」？该标签会从文章中移除。`)) return;
  removeTagMutation.mutate(row.id);
}

/* ------------------------------ 书籍分类 ------------------------------ */

const bookCategoryForm = reactive({ id: null as number | null, name: "", description: "" });
const bookCategorySaving = ref(false);

const bookCategoryMutation = useMutation({
  mutationFn: async () => {
    const payload = {
      name: bookCategoryForm.name.trim(),
      description: bookCategoryForm.description.trim() || undefined,
    };
    if (bookCategoryForm.id) return bookCategoryApi.update(bookCategoryForm.id, payload);
    return bookCategoryApi.create(payload);
  },
  onSuccess: () => {
    toast.success(bookCategoryForm.id ? "书籍分类已更新" : "书籍分类已创建");
    resetBookCategoryForm();
    queryClient.invalidateQueries({ queryKey: qk.category.book });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function resetBookCategoryForm() {
  bookCategoryForm.id = null;
  bookCategoryForm.name = "";
  bookCategoryForm.description = "";
}

function editBookCategory(row: BookCategory) {
  bookCategoryForm.id = row.id;
  bookCategoryForm.name = row.name;
  bookCategoryForm.description = row.description ?? "";
}

function saveBookCategory() {
  if (!bookCategoryForm.name.trim()) return toast.error("分类名称不能为空");
  bookCategorySaving.value = true;
  bookCategoryMutation
    .mutateAsync()
    .catch(() => undefined)
    .finally(() => {
      bookCategorySaving.value = false;
    });
}

const removeBookCategoryMutation = useMutation({
  mutationFn: (id: number) => bookCategoryApi.remove(id),
  onSuccess: () => {
    toast.success("书籍分类已删除");
    queryClient.invalidateQueries({ queryKey: qk.category.book });
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function removeBookCategory(row: BookCategory) {
  if (!window.confirm(`删除书籍分类「${row.name}」？该分类下的书会变为未分类。`)) return;
  removeBookCategoryMutation.mutate(row.id);
}
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-6 pb-16">
    <div class="py-4">
      <RouterLink
        to="/admin"
        class="font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        ← 管理后台
      </RouterLink>
    </div>

    <header class="border-b-2 border-border pb-8">
      <p class="mb-3 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">// ADMIN · TAXONOMY</p>
      <h1 class="text-[clamp(2rem,5vw,3.2rem)] leading-[1.05] font-bold tracking-[-0.04em]">分类与标签</h1>
      <p class="mt-3 max-w-[60ch] text-muted-foreground">
        维护文章分类、文章标签与书籍分类。删除分类前请确认关联内容。
      </p>
    </header>

    <div v-if="!authStore.isAdmin" class="py-24 text-center font-mono text-sm text-muted-foreground">
      当前账号没有管理员权限
    </div>

    <template v-else>
      <div class="flex flex-wrap items-center gap-1.5 border-b-2 border-border py-4" role="tablist" aria-label="管理对象">
        <button
          v-for="item in tabs"
          :key="item.key"
          class="cursor-pointer border-2 border-border px-4 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] uppercase transition-colors hover:bg-muted"
          :class="tab === item.key ? 'bg-foreground text-background hover:bg-foreground' : ''"
          :aria-selected="tab === item.key"
          role="tab"
          @click="tab = item.key"
        >
          {{ item.label }}
        </button>
      </div>

      <!-- 文章分类 -->
      <section v-if="tab === 'category'" class="grid gap-8 pt-8 lg:grid-cols-[340px_1fr]">
        <form class="h-fit border-2 border-border p-5" @submit.prevent="saveCategory">
          <h2 class="font-mono text-sm font-bold tracking-[0.06em]">
            {{ categoryForm.id ? "编辑分类" : "新建分类" }}
          </h2>
          <div class="mt-4 grid gap-3">
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">名称</span>
              <input
                v-model="categoryForm.name"
                maxlength="50"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
                placeholder="例如：前端"
              />
            </label>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">描述</span>
              <input
                v-model="categoryForm.description"
                maxlength="200"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
                placeholder="可选"
              />
            </label>
          </div>
          <div class="mt-4 flex gap-2">
            <button
              type="submit"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-foreground bg-foreground px-4 font-mono text-[11px] font-bold text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:opacity-50"
              :disabled="categorySaving"
            >
              <Check class="size-3.5" />{{ categoryForm.id ? "更新" : "创建" }}
            </button>
            <button
              v-if="categoryForm.id"
              type="button"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-border px-3 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted"
              @click="resetCategoryForm"
            >
              <X class="size-3.5" />取消
            </button>
          </div>
        </form>

        <div>
          <div class="flex items-center justify-between border-b-2 border-border pb-2">
            <h2 class="font-mono text-sm font-bold tracking-[0.06em]">全部分类</h2>
            <span class="font-mono text-[11px] text-muted-foreground">{{ categories?.length ?? 0 }} 个</span>
          </div>
          <p v-if="categoriesPending" class="py-12 text-center font-mono text-sm text-muted-foreground">加载中…</p>
          <ul v-else class="divide-y divide-line">
            <li v-for="row in categories" :key="row.id" class="flex items-center gap-3 py-3">
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold">{{ row.name }}</p>
                <p class="truncate font-mono text-[10px] text-muted-foreground">
                  /{{ row.slug }} · {{ row.articleCount ?? 0 }} 篇文章
                  <span v-if="row.description"> · {{ row.description }}</span>
                </p>
              </div>
              <button
                class="grid size-8 cursor-pointer place-items-center border-2 border-border transition-colors hover:bg-muted"
                aria-label="编辑分类"
                @click="editCategory(row)"
              >
                <Pencil class="size-3.5" />
              </button>
              <button
                class="grid size-8 cursor-pointer place-items-center border-2 border-destructive text-destructive transition-colors hover:bg-destructive hover:text-background"
                aria-label="删除分类"
                @click="removeCategory(row)"
              >
                <Trash2 class="size-3.5" />
              </button>
            </li>
            <li v-if="!categories?.length" class="py-12 text-center font-mono text-sm text-muted-foreground">
              还没有分类
            </li>
          </ul>
        </div>
      </section>

      <!-- 文章标签 -->
      <section v-else-if="tab === 'tag'" class="grid gap-8 pt-8 lg:grid-cols-[340px_1fr]">
        <form class="h-fit border-2 border-border p-5" @submit.prevent="saveTag">
          <h2 class="font-mono text-sm font-bold tracking-[0.06em]">
            {{ tagForm.id ? "编辑标签" : "新建标签" }}
          </h2>
          <div class="mt-4 grid gap-3">
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">名称</span>
              <input
                v-model="tagForm.name"
                maxlength="50"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
                placeholder="例如：Vue"
              />
            </label>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">所属分类</span>
              <select
                v-model="tagForm.categoryId"
                class="h-10 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
              >
                <option :value="null">请选择分类</option>
                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </label>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">颜色</span>
              <div class="flex gap-2">
                <input
                  v-model="tagForm.color"
                  maxlength="7"
                  class="h-10 min-w-0 flex-1 border-2 border-border bg-background px-3 font-mono text-sm outline-none focus:border-[var(--ring)]"
                  placeholder="#RRGGBB"
                />
                <input
                  v-model="tagForm.color"
                  type="color"
                  class="h-10 w-12 cursor-pointer border-2 border-border bg-background p-1"
                  aria-label="选择标签颜色"
                />
              </div>
            </label>
          </div>
          <div class="mt-4 flex gap-2">
            <button
              type="submit"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-foreground bg-foreground px-4 font-mono text-[11px] font-bold text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:opacity-50"
              :disabled="tagSaving"
            >
              <Check class="size-3.5" />{{ tagForm.id ? "更新" : "创建" }}
            </button>
            <button
              v-if="tagForm.id"
              type="button"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-border px-3 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted"
              @click="resetTagForm"
            >
              <X class="size-3.5" />取消
            </button>
          </div>
        </form>

        <div>
          <div class="flex items-center justify-between border-b-2 border-border pb-2">
            <h2 class="font-mono text-sm font-bold tracking-[0.06em]">全部标签</h2>
            <span class="font-mono text-[11px] text-muted-foreground">{{ tags?.length ?? 0 }} 个</span>
          </div>
          <p v-if="tagsPending" class="py-12 text-center font-mono text-sm text-muted-foreground">加载中…</p>
          <ul v-else class="divide-y divide-line">
            <li v-for="row in tags" :key="row.id" class="flex items-center gap-3 py-3">
              <span
                class="size-3 shrink-0 border border-line"
                :style="{ background: row.color || 'var(--muted)' }"
                aria-hidden="true"
              ></span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold">{{ row.name }}</p>
                <p class="truncate font-mono text-[10px] text-muted-foreground">
                  /{{ row.slug }} · {{ row.category?.name ?? "未归类" }} · {{ row.articleCount ?? 0 }} 篇文章
                </p>
              </div>
              <button
                class="grid size-8 cursor-pointer place-items-center border-2 border-border transition-colors hover:bg-muted"
                aria-label="编辑标签"
                @click="editTag(row)"
              >
                <Pencil class="size-3.5" />
              </button>
              <button
                class="grid size-8 cursor-pointer place-items-center border-2 border-destructive text-destructive transition-colors hover:bg-destructive hover:text-background"
                aria-label="删除标签"
                @click="removeTag(row)"
              >
                <Trash2 class="size-3.5" />
              </button>
            </li>
            <li v-if="!tags?.length" class="py-12 text-center font-mono text-sm text-muted-foreground">
              还没有标签
            </li>
          </ul>
        </div>
      </section>

      <!-- 书籍分类 -->
      <section v-else class="grid gap-8 pt-8 lg:grid-cols-[340px_1fr]">
        <form class="h-fit border-2 border-border p-5" @submit.prevent="saveBookCategory">
          <h2 class="font-mono text-sm font-bold tracking-[0.06em]">
            {{ bookCategoryForm.id ? "编辑书籍分类" : "新建书籍分类" }}
          </h2>
          <div class="mt-4 grid gap-3">
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">名称</span>
              <input
                v-model="bookCategoryForm.name"
                maxlength="50"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
                placeholder="例如：技术"
              />
            </label>
            <label class="grid gap-1.5">
              <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">描述</span>
              <input
                v-model="bookCategoryForm.description"
                maxlength="255"
                class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
                placeholder="可选"
              />
            </label>
          </div>
          <div class="mt-4 flex gap-2">
            <button
              type="submit"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-foreground bg-foreground px-4 font-mono text-[11px] font-bold text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:opacity-50"
              :disabled="bookCategorySaving"
            >
              <Check class="size-3.5" />{{ bookCategoryForm.id ? "更新" : "创建" }}
            </button>
            <button
              v-if="bookCategoryForm.id"
              type="button"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-border px-3 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-muted"
              @click="resetBookCategoryForm"
            >
              <X class="size-3.5" />取消
            </button>
          </div>
        </form>

        <div>
          <div class="flex items-center justify-between border-b-2 border-border pb-2">
            <h2 class="font-mono text-sm font-bold tracking-[0.06em]">全部书籍分类</h2>
            <span class="font-mono text-[11px] text-muted-foreground">{{ bookCategories?.length ?? 0 }} 个</span>
          </div>
          <p v-if="bookCategoriesPending" class="py-12 text-center font-mono text-sm text-muted-foreground">加载中…</p>
          <ul v-else class="divide-y divide-line">
            <li v-for="row in bookCategories" :key="row.id" class="flex items-center gap-3 py-3">
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold">{{ row.name }}</p>
                <p class="truncate font-mono text-[10px] text-muted-foreground">
                  /{{ row.slug }} · {{ row.bookCount ?? 0 }} 本书
                  <span v-if="row.description"> · {{ row.description }}</span>
                </p>
              </div>
              <button
                class="grid size-8 cursor-pointer place-items-center border-2 border-border transition-colors hover:bg-muted"
                aria-label="编辑书籍分类"
                @click="editBookCategory(row)"
              >
                <Pencil class="size-3.5" />
              </button>
              <button
                class="grid size-8 cursor-pointer place-items-center border-2 border-destructive text-destructive transition-colors hover:bg-destructive hover:text-background"
                aria-label="删除书籍分类"
                @click="removeBookCategory(row)"
              >
                <Trash2 class="size-3.5" />
              </button>
            </li>
            <li v-if="!bookCategories?.length" class="py-12 text-center font-mono text-sm text-muted-foreground">
              还没有书籍分类
            </li>
          </ul>
        </div>
      </section>
    </template>
  </div>
</template>
