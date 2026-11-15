<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { toast } from "vue-sonner";
import { ArrowLeft, LoaderCircle, Save } from "@lucide/vue";
import {
  articleApi,
  type ArticleStatus,
  type ArticleWritePayload,
} from "@/lib/articleApi";
import { categoryApi, tagApi } from "@/lib/taxonomyApi";
import { apiErrorMessage } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import { useAuthDialog } from "@/composables/useAuthDialog";

/**
 * 独立文章编辑页
 * - /me/articles/new、/me/articles/:id/edit
 * - /admin/articles/new、/admin/articles/:id/edit
 * - 左侧 Markdown 输入，右侧实时渲染并消毒后的 HTML 预览
 */
const route = useRoute();
const router = useRouter();
const queryClient = useQueryClient();
const authStore = useAuthStore();
const { open: authOpen } = useAuthDialog();

const articleId = computed(() => (route.params.id ? String(route.params.id) : ""));
const isEdit = computed(() => articleId.value !== "");
const inAdmin = computed(() => route.path.startsWith("/admin"));
const listPath = computed(() => (inAdmin.value ? "/admin/articles" : "/me/articles"));

interface FormState {
  title: string;
  summary: string;
  content: string;
  categoryId: number | null;
  tagIds: number[];
  status: ArticleStatus;
}

const emptyForm = (): FormState => ({
  title: "",
  summary: "",
  content: "",
  categoryId: null,
  tagIds: [],
  status: 0,
});

const form = reactive<FormState>(emptyForm());

function resetForm() {
  Object.assign(form, emptyForm());
}

const {
  data: detail,
  isPending: detailPending,
  isError: detailError,
  error: detailErrorValue,
} = useQuery({
  queryKey: computed(() => qk.article.byId(Number(articleId.value) || 0)),
  queryFn: async () => (await articleApi.detail(articleId.value)).data,
  enabled: computed(() => isEdit.value && authStore.isLoggedIn),
});

watch(detail, (value) => {
  if (!value) return;
  form.title = value.title ?? "";
  form.summary = value.summary ?? "";
  form.content = value.content ?? "";
  form.categoryId = value.categoryId ?? null;
  form.tagIds = (value.tags ?? []).map((t) => t.id);
  form.status = value.status === 1 ? 1 : 0;
});

watch(articleId, (id) => {
  if (!id) resetForm();
});

const { data: categories } = useQuery({
  queryKey: qk.category.list,
  queryFn: async () => (await categoryApi.list()).data,
  enabled: computed(() => authStore.isLoggedIn),
  staleTime: 60_000,
});

const { data: tags } = useQuery({
  queryKey: qk.tag.list,
  queryFn: async () => (await tagApi.list(1, 100)).data,
  enabled: computed(() => authStore.isLoggedIn),
  staleTime: 60_000,
});

function toggleTag(id: number) {
  const index = form.tagIds.indexOf(id);
  if (index >= 0) form.tagIds.splice(index, 1);
  else form.tagIds.push(id);
}

/** 标签按分类收口：选了分类就只显示该分类下的标签 */
const availableTags = computed(() => {
  const all = tags.value ?? [];
  if (!form.categoryId) return all;
  return all.filter((t) => Number(t.categoryId) === Number(form.categoryId));
});

/** 切换分类时清掉不属于新分类的已选标签 */
watch([() => form.categoryId, () => tags.value], () => {
  if (!tags.value) return;
  const allowed = new Set(availableTags.value.map((t) => t.id));
  form.tagIds = form.tagIds.filter((id) => allowed.has(id));
});

/** 实时预览：marked 渲染后交给 DOMPurify 消毒 */
const previewHtml = computed(() => {
  if (!form.content.trim()) return "";
  const html = marked.parse(form.content, {
    async: false,
    gfm: true,
    breaks: false,
  }) as string;
  return DOMPurify.sanitize(html);
});

const { mutate: saveMutate, isPending: saving } = useMutation({
  mutationFn: async (status: ArticleStatus) => {
    const payload: ArticleWritePayload = {
      title: form.title.trim(),
      summary: form.summary.trim() || undefined,
      content: form.content,
      // 更新时可显式置空分类；创建接口只接受正整数或省略
      categoryId: form.categoryId ?? (isEdit.value ? null : undefined),
      tagIds: form.tagIds,
      status,
    };
    if (isEdit.value) return articleApi.update(articleId.value, payload);
    return articleApi.create(payload);
  },
  onSuccess: (_result, status) => {
    toast.success(status === 1 ? "文章已发布" : "草稿已保存");
    queryClient.invalidateQueries({ queryKey: qk.article.all });
    router.push(listPath.value);
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function save(status: 0 | 1) {
  if (!form.title.trim()) return toast.error("请填写标题");
  if (!form.content.trim()) return toast.error("请填写正文");
  saveMutate(status);
}
</script>

<template>
  <div class="mx-auto max-w-[1280px] px-6 pb-16">
    <div class="py-4">
      <RouterLink
        :to="listPath"
        class="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
      >
        <ArrowLeft class="size-3.5" aria-hidden="true" />
        返回文章管理
      </RouterLink>
    </div>

    <header class="flex flex-wrap items-end justify-between gap-4 border-b-2 border-border pb-6">
      <div>
        <p class="mb-3 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
          // {{ isEdit ? "EDIT_POST" : "NEW_POST" }}
        </p>
        <h1 class="text-[clamp(1.9rem,4vw,2.8rem)] leading-[1.08] font-bold tracking-[-0.04em]">
          {{ isEdit ? "编辑文章" : "新建文章" }}
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="h-10 cursor-pointer border-2 border-border px-4 font-mono text-xs font-bold uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="saving"
          @click="save(0)"
        >
          保存草稿
        </button>
        <button
          type="button"
          class="inline-flex h-10 cursor-pointer items-center gap-2 border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="saving"
          @click="save(1)"
        >
          <LoaderCircle v-if="saving" class="size-3.5 animate-spin" aria-hidden="true" />
          <Save v-else class="size-3.5" aria-hidden="true" />
          {{ saving ? "保存中…" : "发布" }}
        </button>
      </div>
    </header>

    <div v-if="!authStore.isLoggedIn" class="py-24 text-center">
      <p class="font-mono text-sm text-muted-foreground">登录后才能编辑文章</p>
      <button
        class="mt-5 h-11 cursor-pointer border-2 border-foreground bg-foreground px-5 font-mono text-xs font-bold tracking-[0.06em] text-background uppercase"
        @click="authOpen = true"
      >
        登录 / 注册
      </button>
    </div>

    <div v-else-if="isEdit && detailPending" class="py-24 text-center font-mono text-sm text-muted-foreground">
      加载中…
    </div>

    <div v-else-if="isEdit && detailError" class="py-24 text-center font-mono text-sm text-muted-foreground">
      {{ apiErrorMessage(detailErrorValue) || "文章加载失败" }}
    </div>

    <form v-else class="pt-6" @submit.prevent="save(1)">
      <!-- 元数据 -->
      <div class="grid gap-4 md:grid-cols-2">
        <label class="grid gap-1.5 md:col-span-2">
          <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">标题</span>
          <input
            v-model="form.title"
            maxlength="200"
            class="h-11 border-2 border-border bg-background px-3 text-base font-semibold outline-none focus:border-[var(--ring)]"
            placeholder="文章标题"
          />
        </label>

        <label class="grid gap-1.5 md:col-span-2">
          <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">摘要</span>
          <input
            v-model="form.summary"
            maxlength="500"
            class="h-10 border-2 border-border bg-background px-3 text-sm outline-none focus:border-[var(--ring)]"
            placeholder="可选，列表页展示"
          />
        </label>

        <label class="grid gap-1.5">
          <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">分类</span>
          <select
            v-model="form.categoryId"
            class="h-10 border-2 border-border bg-background px-2 font-mono text-xs outline-none focus:border-[var(--ring)]"
          >
            <option :value="null">未分类</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>

        <div class="grid gap-1.5">
          <span class="font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">标签</span>
          <div class="flex min-h-10 flex-wrap items-center gap-1.5">
            <button
              v-for="t in availableTags"
              :key="t.id"
              type="button"
              class="cursor-pointer border-2 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.04em] transition-colors"
              :class="
                form.tagIds.includes(t.id)
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border hover:bg-muted'
              "
              @click="toggleTag(t.id)"
            >
              {{ t.name }}
              <span v-if="!form.categoryId && t.category" class="ml-1 opacity-60">{{ t.category.name }}</span>
            </button>
            <span v-if="!availableTags.length" class="font-mono text-[10px] text-muted-foreground">
              {{ form.categoryId ? "该分类下暂无标签" : "暂无标签" }}
            </span>
          </div>
        </div>
      </div>

      <!-- 双栏编辑器 -->
      <div class="mt-6 grid border-2 border-border lg:h-[68vh] lg:min-h-[480px] lg:grid-cols-2">
        <section class="flex min-h-0 flex-col border-b-2 border-border lg:border-r-2 lg:border-b-0">
          <div
            class="flex items-center justify-between border-b-2 border-border bg-muted px-3 py-2 font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase"
          >
            <span>Markdown</span>
            <span class="tabular-nums normal-case">{{ form.content.length }} 字符</span>
          </div>
          <textarea
            v-model="form.content"
            class="min-h-[380px] flex-1 resize-none bg-background p-4 font-mono text-[13px] leading-relaxed outline-none lg:min-h-0"
            placeholder="# 标题&#10;&#10;在这里输入 Markdown，右侧实时预览。"
            spellcheck="false"
          ></textarea>
        </section>

        <section class="flex min-h-0 flex-col">
          <div
            class="flex items-center justify-between border-b-2 border-border bg-muted px-3 py-2 font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase"
          >
            <span>HTML 预览</span>
            <span class="normal-case">实时</span>
          </div>
          <div class="min-h-[380px] flex-1 overflow-y-auto p-5 lg:min-h-0">
            <div v-if="!previewHtml" class="font-mono text-xs text-muted-foreground">
              左侧输入 Markdown，这里会显示渲染效果。
            </div>
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div v-else class="md-preview" v-html="previewHtml"></div>
          </div>
        </section>
      </div>
    </form>
  </div>
</template>

<style scoped>
.md-preview {
  font-size: 15px;
  line-height: 1.75;
}

.md-preview :deep(h1),
.md-preview :deep(h2),
.md-preview :deep(h3),
.md-preview :deep(h4) {
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 1.6em 0 0.6em;
  line-height: 1.3;
}
.md-preview :deep(h1) {
  font-size: 1.6em;
}
.md-preview :deep(h2) {
  font-size: 1.3em;
}
.md-preview :deep(h3) {
  font-size: 1.1em;
}
.md-preview :deep(p) {
  margin: 0.9em 0;
}
.md-preview :deep(a) {
  color: var(--brand);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.md-preview :deep(ul),
.md-preview :deep(ol) {
  margin: 0.9em 0;
  padding-left: 1.5em;
}
.md-preview :deep(ul) {
  list-style: square;
}
.md-preview :deep(li) {
  margin: 0.35em 0;
}
.md-preview :deep(li::marker) {
  color: var(--primary);
}
.md-preview :deep(blockquote) {
  border-left: 4px solid var(--primary);
  background: var(--muted);
  padding: 0.7em 1em;
  margin: 1.2em 0;
}
.md-preview :deep(blockquote p) {
  margin: 0;
}
.md-preview :deep(pre) {
  border: 2px solid var(--border);
  background: var(--muted);
  padding: 0.9em 1em;
  margin: 1.2em 0;
  overflow-x: auto;
  font-size: 0.88em;
  line-height: 1.6;
}
.md-preview :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.9em;
  background: var(--muted);
  border: 1px solid var(--line);
  padding: 0.1em 0.35em;
}
.md-preview :deep(pre code) {
  border: 0;
  background: none;
  padding: 0;
}
.md-preview :deep(img) {
  display: block;
  max-width: 100%;
  border: 2px solid var(--border);
  margin: 1.2em auto;
}
.md-preview :deep(hr) {
  border: 0;
  border-top: 2px solid var(--border);
  margin: 2em 0;
}
.md-preview :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 1.2em 0;
  font-size: 0.94em;
}
.md-preview :deep(th),
.md-preview :deep(td) {
  border: 2px solid var(--border);
  padding: 0.5em 0.75em;
  text-align: left;
}
.md-preview :deep(th) {
  background: var(--muted);
  font-weight: 700;
}
.md-preview :deep(strong) {
  font-weight: 700;
}
</style>
