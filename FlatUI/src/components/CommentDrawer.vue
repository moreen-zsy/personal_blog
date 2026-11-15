<script setup lang="ts">
import { computed, ref } from "vue";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";
import { toast } from "vue-sonner";
import { z } from "zod";
import { Send, X } from "@lucide/vue";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { commentApi } from "@/lib/commentApi";
import { apiErrorMessage, pageResult } from "@/lib/rest";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import type { CommentItem } from "@/lib/commentApi";

/**
 * 评论抽屉：文章阅读页右侧滑出
 * - 数据复用 qk.comment.byArticle，与列表页共享缓存
 * - 游客需昵称，登录用户直接发表
 */
const props = defineProps<{
  articleId: number;
  open: boolean;
  commentCount?: number;
  /** 发表成功后回调（用于刷新文章评论数等） */
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const authStore = useAuthStore();
const queryClient = useQueryClient();

const isOpen = computed({
  get: () => props.open,
  set: (v: boolean) => emit("update:open", v),
});

/* ---------- 列表（无限分页） ---------- */
const {
  data: commentPages,
  fetchNextPage: fetchMoreComments,
  hasNextPage: hasMoreComments,
  isFetchingNextPage: isFetchingComments,
  isPending: commentsPending,
} = useInfiniteQuery({
  queryKey: computed(() => qk.comment.byArticle(props.articleId)),
  queryFn: async ({ pageParam }) =>
    pageResult(await commentApi.byArticle(props.articleId, pageParam, 10)),
  initialPageParam: 1,
  getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  enabled: computed(() => Number.isFinite(props.articleId)),
});

const comments = computed(() => commentPages.value?.pages.flatMap((p) => p.list) ?? []);

function invalidateComments() {
  queryClient.invalidateQueries({ queryKey: qk.comment.byArticle(props.articleId) });
  queryClient.invalidateQueries({ queryKey: qk.article.byId(props.articleId) });
  queryClient.invalidateQueries({ queryKey: qk.article.all });
}

/* ---------- 发表评论 ---------- */
const commentSchema = z.object({
  nickname: z.string().trim().max(50, "昵称最多 50 个字符"),
  content: z.string().trim().min(1, "评论内容不能为空").max(1000, "评论最多 1000 字"),
});

const {
  handleSubmit: handleCommentSubmit,
  isSubmitting: isCommentSubmitting,
  setFieldError,
  resetForm: resetCommentForm,
} = useForm({
  validationSchema: toTypedSchema(commentSchema),
  initialValues: { nickname: "", content: "" },
});

const commentMutation = useMutation({
  mutationFn: async (input: { content: string; nickname?: string }) =>
    (
      await commentApi.create({
        articleId: props.articleId,
        content: input.content,
        ...(authStore.isLoggedIn ? {} : { nickname: input.nickname }),
      })
    ).data,
  onSuccess: (created) => {
    if (created && "status" in created && created.status === 0) {
      toast.success("评论已提交，等待审核");
    } else {
      toast.success("评论成功");
    }
    resetCommentForm();
    invalidateComments();
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

const onCommentSubmit = handleCommentSubmit(async (values) => {
  if (!authStore.isLoggedIn && !values.nickname.trim()) {
    setFieldError("nickname", "请填写昵称");
    return;
  }
  try {
    await commentMutation.mutateAsync({ content: values.content, nickname: values.nickname });
  } catch {
    /* 错误已在 mutation.onError 处理 */
  }
});

/* ---------- 回复 ---------- */
const replyTargetId = ref<number | null>(null);
const replyContent = ref("");
const replyingId = ref<number | null>(null);

const replyMutation = useMutation({
  mutationFn: async (input: { id: number; content: string }) =>
    (
      await commentApi.reply(input.id, {
        content: input.content,
        ...(authStore.isLoggedIn ? {} : { nickname: "访客" }),
      })
    ).data,
  onSuccess: (created) => {
    if (created && "status" in created && created.status === 0) {
      toast.success("回复已提交，等待审核");
    } else {
      toast.success("回复成功");
    }
    replyTargetId.value = null;
    replyContent.value = "";
    invalidateComments();
  },
  onError: (e) => toast.error(apiErrorMessage(e)),
});

function startReply(id: number) {
  replyTargetId.value = replyTargetId.value === id ? null : id;
  replyContent.value = "";
}

async function submitReply(id: number) {
  const content = replyContent.value.trim();
  if (!content) {
    toast.error("回复内容不能为空");
    return;
  }
  replyingId.value = id;
  try {
    await replyMutation.mutateAsync({ id, content });
  } finally {
    replyingId.value = null;
  }
}

/* ---------- 工具 ---------- */
function formatDate(v?: string | null): string {
  if (!v) return "";
  return v.slice(0, 10);
}

function commentAuthor(c: Pick<CommentItem, "user" | "nickname">): string {
  return c.user?.nickname || c.user?.username || c.nickname || "访客";
}
</script>

<template>
  <Drawer v-model:open="isOpen" swipe-direction="right">
    <DrawerContent class="flex h-full max-h-[100dvh] flex-col border-l-2 border-border bg-background p-0">
      <DrawerHeader class="flex shrink-0 items-center gap-3 border-b-2 border-border px-5 py-4 text-left">
        <DrawerTitle class="font-mono text-lg font-bold">评论 {{ commentCount ?? 0 }}</DrawerTitle>
        <DrawerDescription class="sr-only">文章评论列表与发表评论</DrawerDescription>
        <DrawerClose
          class="ml-auto grid size-8 cursor-pointer place-items-center border-2 border-border bg-background transition-colors hover:bg-muted"
          aria-label="关闭评论"
        >
          <X class="size-4" aria-hidden="true" />
        </DrawerClose>
      </DrawerHeader>

      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <!-- 发表评论 -->
        <form v-if="authStore.isLoggedIn" class="grid gap-3" novalidate @submit="onCommentSubmit">
          <FormField v-slot="{ componentField }" name="content">
            <FormItem>
              <FormControl>
                <Textarea
                  placeholder="说点什么…（最多 1000 字）"
                  maxlength="1000"
                  rows="3"
                  class="text-sm"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
          <div class="flex items-center justify-end">
            <button
              type="submit"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-foreground bg-foreground px-3.5 font-mono text-[11px] font-bold tracking-[0.08em] text-background uppercase transition-colors hover:bg-primary hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="isCommentSubmitting || commentMutation.isPending.value"
            >
              <Send class="size-3.5" aria-hidden="true" />
              {{ isCommentSubmitting ? "提交中…" : "发表评论" }}
            </button>
          </div>
        </form>

        <!-- 未登录提示 -->
        <div v-else class="flex items-center gap-3 border-2 border-border px-4 py-3">
          <span class="grid size-8 shrink-0 place-items-center bg-muted font-mono text-xs font-bold text-foreground">
            ?
          </span>
          <div class="min-w-0 font-mono text-xs leading-relaxed text-muted-foreground">
            <RouterLink to="/me" class="font-bold text-brand underline underline-offset-2" @click="isOpen = false">
              登录 / 注册
            </RouterLink>
            即可发布评论
          </div>
        </div>

        <!-- 游客昵称表单 -->
        <form v-if="!authStore.isLoggedIn" class="mt-4 grid gap-3" novalidate @submit="onCommentSubmit">
          <FormField v-slot="{ componentField }" name="nickname">
            <FormItem>
              <FormLabel class="font-mono text-[11px] tracking-[0.08em] uppercase">昵称</FormLabel>
              <FormControl>
                <Input placeholder="你的昵称" autocomplete="nickname" class="h-9 text-sm" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="content">
            <FormItem>
              <FormControl>
                <Textarea
                  placeholder="说点什么…（最多 1000 字）"
                  maxlength="1000"
                  rows="3"
                  class="text-sm"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <div class="flex items-center justify-end">
            <button
              type="submit"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-foreground bg-foreground px-3.5 font-mono text-[11px] font-bold tracking-[0.08em] text-background uppercase transition-colors hover:bg-primary hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="isCommentSubmitting || commentMutation.isPending.value"
            >
              <Send class="size-3.5" aria-hidden="true" />
              {{ isCommentSubmitting ? "提交中…" : "发表评论" }}
            </button>
          </div>
        </form>

        <!-- 列表 -->
        <div class="mt-6 border-t-2 border-border pt-1">
          <div v-if="commentsPending" class="py-10 text-center font-mono text-sm text-muted-foreground">加载中…</div>

          <div v-else-if="comments.length === 0" class="py-10 text-center font-mono text-sm text-muted-foreground">
            还没有评论，来抢沙发
          </div>

          <article v-for="c in comments" v-else :key="c.id" class="border-b border-line py-4">
            <div class="flex items-center gap-2.5">
              <span
                class="grid size-7 shrink-0 place-items-center bg-foreground font-mono text-[11px] font-bold text-background"
              >
                {{ commentAuthor(c).charAt(0).toUpperCase() }}
              </span>
              <div class="min-w-0">
                <b class="block truncate text-[13px] font-semibold">{{ commentAuthor(c) }}</b>
                <span class="font-mono text-[11px] text-muted-foreground">{{ formatDate(c.createdAt) }}</span>
              </div>
              <button
                class="ml-auto cursor-pointer font-mono text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-brand"
                @click="startReply(c.id)"
              >
                {{ replyTargetId === c.id ? "取消" : "回复" }}
              </button>
            </div>

            <p class="mt-2 text-[14px] leading-relaxed whitespace-pre-wrap">{{ c.content }}</p>

            <!-- 内联回复表单 -->
            <div v-if="replyTargetId === c.id" class="mt-3 flex gap-2">
              <Input
                v-model="replyContent"
                placeholder="回复内容…"
                class="h-9 flex-1 text-sm"
                maxlength="1000"
                @keyup.enter="submitReply(c.id)"
              />
              <button
                class="inline-flex h-9 shrink-0 cursor-pointer items-center border-2 border-foreground bg-foreground px-3 font-mono text-[11px] font-bold tracking-[0.08em] text-background uppercase transition-colors hover:border-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="replyingId === c.id || !replyContent.trim()"
                @click="submitReply(c.id)"
              >
                {{ replyingId === c.id ? "…" : "回复" }}
              </button>
            </div>

            <!-- 楼中楼 -->
            <div v-if="c.replies && c.replies.length" class="mt-3 border-l-2 border-line pl-3">
              <div v-for="r in c.replies" :key="r.id" class="border-b border-line py-2.5 last:border-b-0">
                <div class="flex items-center gap-2">
                  <span
                    class="grid size-6 shrink-0 place-items-center bg-muted font-mono text-[10px] font-bold text-foreground"
                  >
                    {{ commentAuthor(r).charAt(0).toUpperCase() }}
                  </span>
                  <b class="text-[12px] font-semibold">{{ commentAuthor(r) }}</b>
                  <span class="font-mono text-[10px] text-muted-foreground">{{ formatDate(r.createdAt) }}</span>
                </div>
                <p class="mt-1.5 text-[13px] leading-relaxed whitespace-pre-wrap">{{ r.content }}</p>
              </div>
            </div>
          </article>

          <!-- 加载更多 -->
          <div v-if="comments.length > 0" class="py-5 text-center">
            <button
              v-if="hasMoreComments"
              class="cursor-pointer border-2 border-border px-4 py-2 font-mono text-[11px] font-bold tracking-[0.08em] uppercase transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="isFetchingComments"
              @click="fetchMoreComments()"
            >
              {{ isFetchingComments ? "加载中…" : "加载更多评论" }}
            </button>
            <span v-else class="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
              — 没有更多了 —
            </span>
          </div>
        </div>
      </div>
    </DrawerContent>
  </Drawer>
</template>
